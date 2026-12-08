import fs from 'node:fs/promises';
import path from 'node:path';
import makeWASocket, {
  Browsers,
  DisconnectReason,
  fetchLatestBaileysVersion,
  fetchLatestWaWebVersion,
  makeCacheableSignalKeyStore,
  useMultiFileAuthState,
} from 'baileys-theme';
import { Boom } from '@hapi/boom';
import pino from 'pino';
import { config } from '../config/index.js';
import { logger } from './logger.js';
import { handleWhatsAppMessage } from '../handlers/whatsappHandler.js';
import { styleText } from '../utils/tinycaps.js';

const silent = pino({ level: 'silent' });

const browser =
  Browsers && typeof Browsers.custom === 'function'
    ? Browsers.custom('win32', 'Chrome', '158.0.8127.108')
    : Browsers && typeof Browsers.windows === 'function'
      ? Browsers.windows('Chrome')
      : undefined;

function statusCodeOf(lastDisconnect) {
  return lastDisconnect?.error instanceof Boom ? lastDisconnect.error.output.statusCode : undefined;
}

/**
 * The Baileys "latest" helper reads a hard-coded version from master, which is
 * often behind. A stale WA Web version makes the server accept the pairing code
 * request but never finish linking (the phone just spins), so prefer the real
 * web.whatsapp.com revision and fall back to the bundled version.
 */
async function resolveVersion() {
  try {
    const { version, isLatest } = await fetchLatestWaWebVersion();
    if (isLatest && version) return version;
  } catch {
    /* fall through */
  }
  try {
    const { version } = await fetchLatestBaileysVersion();
    if (version) return version;
  } catch {
    /* fall through */
  }
  return undefined;
}

/**
 * Creates (or re-creates) the WhatsApp socket for a session.
 * Returns the runtime object the session manager tracks.
 */
export async function createWhatsAppSocket(sessionId, manager, { fresh = false } = {}) {
  const sessionPath = path.join(config.sessionsDir, sessionId);

  if (fresh) await fs.rm(sessionPath, { recursive: true, force: true });
  await fs.mkdir(sessionPath, { recursive: true });

  const { state, saveCreds } = await useMultiFileAuthState(sessionPath);
  const version = await resolveVersion();

  const sock = makeWASocket({
    version,
    auth: {
      creds: state.creds,
      keys: makeCacheableSignalKeyStore(state.keys, silent),
    },
    logger: silent,
    printQRInTerminal: false,
    browser,
    markOnlineOnConnect: true,
    syncFullHistory: false,
    generateHighQualityLinkPreview: false,
    connectTimeoutMs: 60_000,
    keepAliveIntervalMs: 30_000,
  });

  const originalSendMessage = sock.sendMessage.bind(sock);
  sock.sendMessage = async (jid, content, options) => {
    if (content && typeof content === 'object') {
      if (typeof content.text === 'string') content.text = styleText(content.text);
      if (typeof content.caption === 'string') content.caption = styleText(content.caption);
    }
    return originalSendMessage(jid, content, options);
  };

  const runtime = {
    id: sessionId,
    sock,
    connected: false,
    pairingCode: null,
    startedAt: Date.now(),
    lastError: null,
    retries: 0,
  };

  let pairingRequested = false;

  // Safe to call once the socket finished its handshake — i.e. when Baileys
  // starts emitting QR refs. Calling it earlier sends the request on a socket
  // that is not ready, so the server never sees it and the phone spins forever.
  async function requestPairingCode() {
    if (pairingRequested) return;
    if (sock.authState.creds.registered) return;
    if (sock.authState.creds.me) return; // an attempt is already in flight
    pairingRequested = true;

    try {
      runtime.pairingCode = await sock.requestPairingCode(sessionId);
      logger.whatsapp(`Pairing code for ${sessionId}: ${runtime.pairingCode}`, sessionId);
    } catch (error) {
      runtime.lastError = error?.message || 'pairing code failed';
      logger.error('Could not request a pairing code', error, sessionId);
    }
  }

  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('connection.update', (update) => {
    const { connection, lastDisconnect, qr } = update;

    if (qr) void requestPairingCode();

    if (connection === 'open') {
      runtime.connected = true;
      runtime.retries = 0;
      runtime.lastError = null;
      runtime.pairingCode = null;
      logger.success(`Linked as ${sock.user?.id?.split(':')[0] || sessionId}`, sessionId);
    }

    if (connection === 'close') {
      runtime.connected = false;
      const code = statusCodeOf(lastDisconnect);
      runtime.lastError = lastDisconnect?.error?.message || `disconnect ${code ?? 'unknown'}`;

      const loggedOut = code === DisconnectReason.loggedOut || code === DisconnectReason.forbidden;
      if (loggedOut) {
        logger.warn(`Session logged out (${code}). Removing local credentials.`, sessionId);
        manager.remove(sessionId, { removeFiles: true }).catch(() => {});
        return;
      }

      runtime.retries += 1;
      const delay =
        code === DisconnectReason.restartRequired
          ? 1_000
          : Math.min(2_000 * 2 ** runtime.retries, 60_000);
      logger.warn(`Connection closed (${code ?? 'unknown'}). Reconnecting in ${delay / 1000}s.`, sessionId);
      manager.scheduleReconnect(sessionId, delay);
    }
  });

  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify') return;
    for (const message of messages) {
      await handleWhatsAppMessage(runtime, message).catch((error) =>
        logger.error('WhatsApp message handler failed', error, sessionId),
      );
    }
  });

  // Fallback for servers that never emit a QR frame before the pairing window.
  if (!state.creds.registered && !state.creds.me) {
    setTimeout(() => void requestPairingCode(), 8_000);
  }

  return runtime;
}
