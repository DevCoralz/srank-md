import { config } from '../../config/index.js';

export default {
  name: 'ping',
  category: 'tools',
  description: 'Check that the bot is responding.',
  usage: '.ping',
  async execute(ctx) {
    const started = Date.now();
    await ctx.reply(`${config.botName} is up. Checking round trip…`);
    const latency = Date.now() - started;
    await ctx.reply(`🏓 Pong — ${latency} ms (session ${ctx.sessionId}).`);
  },
};
