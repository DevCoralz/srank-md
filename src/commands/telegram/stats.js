import { config } from '../../config/index.js';
import { sessionManager } from '../../core/sessionManager.js';
import { store } from '../../core/store.js';
import { bytes, uptime } from '../../utils/format.js';

export default {
  name: 'stats',
  category: 'stats',
  description: 'Sessions, counters and memory.',
  usage: '/stats',
  ownerOnly: true,
  async execute(ctx) {
    const memory = process.memoryUsage();
    const counters = store.data.counters;
    const sessions = sessionManager.list();

    await ctx.reply(
      [
        `${config.botName} · stats`,
        '',
        `sessions : ${sessions.length}/${config.maxSessions} (${sessions.filter((s) => s.connected).length} linked)`,
        `commands : ${counters.commands} run, ${counters.failed} failed`,
        `messages : ${counters.messages}`,
        `heap     : ${bytes(memory.heapUsed)} / ${bytes(memory.heapTotal)}`,
        `uptime   : ${uptime(process.uptime() * 1000)}`,
        `node     : ${process.version}`,
      ].join('\n'),
    );
  },
};
