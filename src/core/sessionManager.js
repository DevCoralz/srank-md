import fs from 'node:fs/promises';
import path from 'node:path';
import { config } from '../config/index.js';
import { logger } from './logger.js';
import { createWhatsAppSocket } from './whatsapp.js';

class SessionManager {
  constructor() {
    /** @type {Map<string, object>} */
    this.runtimes = new Map();
    this.pendingReconnects = new Map();
  }

  /** Restores every session folder that already holds credentials. */
  async restore() {
    await fs.mkdir(config.sessionsDir, { recursive: true });
    const entries = await fs.readdir(config.sessionsDir, { withFileTypes: true }).catch(() => []);

    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const sessionId = entry.name;
      const sessionPath = path.join(config.sessionsDir, sessionId);

      let creds;
      try {
        creds = JSON.parse(await fs.readFile(path.join(sessionPath, 'creds.json'), 'utf8'));
      } catch {
        continue;
      }

      // A folder from an attempt that never finished linking is useless and
      // blocks a new pairing code (Baileys sees creds.me and skips the request).
      if (!creds?.registered) {
        logger.warn(`Dropping unfinished pairing for ${sessionId}.`, sessionId);
        await fs.rm(sessionPath, { recursive: true, force: true }).catch(() => {});
        continue;
      }

      logger.system(`Restoring session ${sessionId}...`);
      await this.create(sessionId).catch((error) =>
        logger.error(`Could not restore ${sessionId}`, error),
      );
    }

    logger.system(`Active sessions: ${this.runtimes.size}.`);
  }

  async create(sessionId, { fresh = false, reconnect = false } = {}) {
    const current = this.runtimes.get(sessionId);
    if (!reconnect && current && !fresh && (current.connected || current.sock)) {
      return { ok: true, already: true, runtime: current };
    }
    if (!this.runtimes.has(sessionId) && this.runtimes.size >= config.maxSessions) {
      return { ok: false, error: `Maximum of ${config.maxSessions} sessions reached. Disconnect one first.` };
    }

    if (current) {
      try {
        current.sock?.ev?.removeAllListeners?.();
        current.sock?.ws?.close?.();
      } catch {
        /* ignore */
      }
      this.runtimes.delete(sessionId);
    }

    const runtime = await createWhatsAppSocket(sessionId, this, { fresh });
    this.runtimes.set(sessionId, runtime);
    return { ok: true, runtime };
  }

  get(sessionId) {
    return this.runtimes.get(sessionId) || null;
  }

  list() {
    return [...this.runtimes.values()].map((runtime) => ({
      id: runtime.id,
      connected: runtime.connected,
      pairingCode: runtime.pairingCode,
      startedAt: runtime.startedAt,
      retries: runtime.retries,
      lastError: runtime.lastError,
    }));
  }

  async remove(sessionId, { removeFiles = false } = {}) {
    const runtime = this.runtimes.get(sessionId);
    if (runtime) {
      try {
        runtime.sock?.ev?.removeAllListeners?.();
        runtime.sock?.ws?.close?.();
      } catch {
        /* ignore */
      }
      this.runtimes.delete(sessionId);
    }

    const pending = this.pendingReconnects.get(sessionId);
    if (pending) {
      clearTimeout(pending);
      this.pendingReconnects.delete(sessionId);
    }

    if (removeFiles) {
      await fs.rm(path.join(config.sessionsDir, sessionId), { recursive: true, force: true });
    }

    logger.system(`Session removed: ${sessionId}.`);
    return true;
  }

  scheduleReconnect(sessionId, delay) {
    if (this.pendingReconnects.has(sessionId)) return;
    const timer = setTimeout(() => {
      this.pendingReconnects.delete(sessionId);
      if (!this.runtimes.has(sessionId)) return;
      // `reconnect: true` forces a fresh socket; without it create() would hand
      // back the dead runtime and the session would never come back (e.g. the
      // 515 restart WhatsApp sends right after a successful pairing).
      this.create(sessionId, { reconnect: true }).catch((error) =>
        logger.error(`Reconnect failed for ${sessionId}`, error),
      );
    }, delay);
    this.pendingReconnects.set(sessionId, timer);
  }

  async shutdown() {
    for (const timer of this.pendingReconnects.values()) clearTimeout(timer);
    this.pendingReconnects.clear();
    for (const runtime of this.runtimes.values()) {
      try {
        runtime.sock?.ev?.removeAllListeners?.();
        runtime.sock?.ws?.close?.();
      } catch {
        /* ignore */
      }
    }
    this.runtimes.clear();
  }
}

export const sessionManager = new SessionManager();
export default sessionManager;
