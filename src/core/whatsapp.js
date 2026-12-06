import fs from 'node:fs/promises';
import path from 'node:path';
import makeWASocket, {
  Browsers,
  DisconnectReason,
  fetchLatestBaileysVersion,
  makeCacheableSignalKeyStore,
  useMultiFileAuthState,
} from '@whiskeysockets/baileys';
import { Boom } from '@hapi/boom';
import pino from 'pino';
import { config } from '../config/index.js';
import { logger } from './logger.js';
import { handleWhatsAppMessage } from '../handlers/whatsappHandler.js';

const silent = pino({ level: 'silent' });

const browser =
  Browsers && typeof Browsers.windows === 'function' ? Browsers.windows('Chrome') : undefined;

function statusCodeOf(lastDisconnect) {
  return lastDisconnect?.error instanceof Boom ? lastDisconnect.error.output.statusCode : undefined;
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

  let version;
  try {
    ({ version } = await fetchLatestBaileysVersion());
  } catch {
    version = undefined;
  }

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

  const runtime = {
    id: sessionId,
    sock,
    connected: false,
    pairingCode: null,
    startedAt: Date.now(),
    lastError: null,
    retries: 0,
  };

  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('connection.update', (update) => {
    const { connection, lastDisconnect } = update;

    if (connection === 'open') {
      runtime.connected = true;
      runtime.retries = 0;
      runtime.lastError = null;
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

  // Not registered yet → issue an 8-digit pairing code (no QR).
  if (!state.creds.registered) {
    setTimeout(async () => {
      try {
        runtime.pairingCode = await sock.requestPairingCode(sessionId);
        logger.whatsapp(`Pairing code for ${sessionId}: ${runtime.pairingCode}`, sessionId);
      } catch (error) {
        runtime.lastError = error?.message || 'pairing code failed';
        logger.error('Could not request a pairing code', error, sessionId);
      }
    }, 3_000);
  }

  return runtime;
}
