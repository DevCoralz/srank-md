import { config } from '../../config/index.js';
import { uptime } from '../../utils/format.js';

export default {
  name: 'uptime',
  category: 'stats',
  description: 'How long the process and this session have been running.',
  usage: '.uptime',
  async execute(ctx) {
    const sessionStarted = ctx.runtime?.startedAt || Date.now();
    await ctx.reply(
      [
        `*${config.botName} · uptime*`,
        '',
        `process : ${uptime(process.uptime() * 1000)}`,
        `session : ${uptime(Date.now() - sessionStarted)}`,
      ].join('\n'),
    );
  },
};
