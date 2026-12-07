import fs from 'node:fs/promises';
import path from 'node:path';
import { config } from '../config/index.js';
import { logger } from './logger.js';

const FILE = path.join(config.dataDir, 'store.json');
const TMP = `${FILE}.tmp`;

const state = {
  version: 1,
  createdAt: new Date().toISOString(),
  telegramOwnerId: null,
  sessions: {},
  groups: {},
  counters: { commands: 0, failed: 0, messages: 0 },
};

let saveTimer = null;
let ready = false;

async function flush() {
  try {
    await fs.mkdir(config.dataDir, { recursive: true });
    await fs.writeFile(TMP, JSON.stringify(state, null, 2), 'utf8');
    await fs.rename(TMP, FILE);
  } catch (error) {
    logger.error('Could not persist store.json', error);
  }
}

export const store = {
  get data() {
    return state;
  },

  async init() {
    await fs.mkdir(config.dataDir, { recursive: true });
    try {
      const raw = await fs.readFile(FILE, 'utf8');
      const saved = JSON.parse(raw);
      Object.assign(state, saved);
      state.counters = { ...state.counters, ...(saved.counters || {}) };
      state.sessions = saved.sessions || {};
      state.groups = saved.groups || {};
      logger.system(`Loaded settings store (${Object.keys(state.sessions).length} session record(s)).`);
    } catch (error) {
      if (error.code !== 'ENOENT') logger.warn('store.json unreadable, starting fresh.', 'STORE');
    }
    ready = true;
    return state;
  },

  save() {
    if (!ready) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(flush, 250);
  },

  async close() {
    clearTimeout(saveTimer);
    if (ready) await flush();
  },

  /** Per-session settings with defaults filled in. */
  settingsFor(sessionId) {
    const saved = state.sessions[sessionId] || {};
    return {
      prefix: saved.prefix || config.defaultPrefix,
      mode: saved.mode || config.defaultMode,
      sudo: Array.isArray(saved.sudo) ? saved.sudo : [],
      createdAt: saved.createdAt || null,
    };
  },

  updateSession(sessionId, patch) {
    state.sessions[sessionId] = {
      ...(state.sessions[sessionId] || { createdAt: new Date().toISOString() }),
      ...patch,
    };
    this.save();
    return this.settingsFor(sessionId);
  },

  forgetSession(sessionId) {
    delete state.sessions[sessionId];
    this.save();
  },

  groupSettings(chatId) {
    return { antilink: false, ...(state.groups[chatId] || {}) };
  },

  updateGroup(chatId, patch) {
    state.groups[chatId] = { ...(state.groups[chatId] || {}), ...patch };
    this.save();
    return this.groupSettings(chatId);
  },

  get telegramOwnerId() {
    return config.telegram.owners[0] || state.telegramOwnerId || null;
  },

  setTelegramOwnerId(id) {
    if (!id) return;
    state.telegramOwnerId = Number(id);
    logger.system(`Telegram owner claimed: ${id}. Pin it with TELEGRAM_OWNER_IDS to keep it.`);
    this.save();
  },

  bumpCommand(ok) {
    state.counters.commands += 1;
    if (!ok) state.counters.failed += 1;
    this.save();
  },

  bumpMessage() {
    state.counters.messages += 1;
    this.save();
  },
};

export default store;
