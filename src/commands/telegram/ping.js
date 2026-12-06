import { config } from '../../config/index.js';
import { sessionManager } from '../../core/sessionManager.js';

export default {
  name: 'ping',
  category: 'tools',
  description: 'Round-trip check for the control bot.',
  usage: '/ping',
  async execute(ctx) {
    const started = Date.now();
    await ctx.reply('Checking round trip…');
    await ctx.reply(
      `🏓 ${config.botName} online — ${Date.now() - started} ms, ${sessionManager.list().length} session(s).`,
    );
  },
};
