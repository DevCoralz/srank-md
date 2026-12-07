import 'dotenv/config';
import path from 'node:path';

const digits = (value) => String(value || '').replace(/[^0-9]/g, '');
const list = (value) => String(value || '').split(',').map((item) => item.trim()).filter(Boolean);

const dataDir = path.resolve(process.env.DATA_DIR || './data');

export const config = {
  botName: process.env.BOT_NAME || 'SRank MD',
  ownerName: process.env.OWNER_NAME || 'S. Dev',
  ownerTelegram: process.env.OWNER_TELEGRAM || '@devcoralz',
  credit: process.env.POWERED_BY || 'S. Rank Devs',
  // Azula's channel: menu cards are relayed as forwarded from it.
  newsletterJid: process.env.NEWSLETTER_JID || '120363403014941423@newsletter',
  version: '1.0.0',

  telegram: {
    token: process.env.TELEGRAM_BOT_TOKEN || '',
    owners: list(process.env.TELEGRAM_OWNER_IDS).map(Number).filter(Boolean),
    // Secret required to claim the bot when no owner id is configured yet.
    claimCode: process.env.TELEGRAM_CLAIM_CODE || '',
  },

  whatsapp: {
    owners: list(process.env.WHATSAPP_OWNER_NUMBERS).map(digits).filter(Boolean),
  },

  defaultPrefix: process.env.COMMAND_PREFIX || '.',
  defaultMode: process.env.DEFAULT_MODE === 'public' ? 'public' : 'self',
  maxSessions: Number(process.env.MAX_SESSIONS || 5),
  menuImage: process.env.MENU_IMAGE || './assets/brand.jpg',

  dataDir,
  sessionsDir: path.resolve(process.env.SESSIONS_DIR || path.join(dataDir, 'sessions')),

  ai: {
    apiKey: process.env.OPENAI_API_KEY || '',
    baseUrl: (process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/+$/, ''),
    model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
  },

  limits: {
    rateWindowMs: 10_000,
    rateMax: 8,
  },
};

export default config;
