import os from 'node:os';
import { config } from '../../config/index.js';
import { uptime } from '../../utils/format.js';

export default {
  name: 'alive',
  category: 'general',
  description: 'Quick sign-of-life card with host details.',
  usage: '.alive',
  async execute(ctx) {
    await ctx.reply(
      [
        `╭─ ${config.botName} ─╮`,
        `│ online  : yes`,
        `│ host    : ${os.hostname()}`,
        `│ uptime  : ${uptime(process.uptime() * 1000)}`,
        `│ session : ${ctx.sessionId}`,
        `│ mode    : ${ctx.settings.mode}`,
        `╰${'─'.repeat(19)}╯`,
      ].join('\n'),
    );
  },
};
