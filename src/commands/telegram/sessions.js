import { config } from '../../config/index.js';
import { sessionManager } from '../../core/sessionManager.js';
import { uptime } from '../../utils/format.js';

export default {
  name: 'sessions',
  category: 'session',
  description: 'List WhatsApp sessions and their state.',
  usage: '/sessions',
  ownerOnly: true,
  async execute(ctx) {
    const sessions = sessionManager.list();

    if (!sessions.length) {
      return ctx.reply(`No sessions yet. Link one with /connect <number>.`);
    }

    const rows = sessions.map((session) => {
      const state = session.connected
        ? '🟢 linked'
        : session.pairingCode
          ? `🟡 waiting for code ${session.pairingCode}`
          : `⚪ connecting${session.lastError ? ` (${session.lastError})` : ''}`;
      return `+${session.id} — ${state}\n   up ${uptime(Date.now() - session.startedAt)}, retries ${session.retries}`;
    });

    await ctx.reply(
      [`${config.botName} · ${sessions.length}/${config.maxSessions} session(s)`, '', ...rows].join('\n'),
    );
  },
};
