import { askAI } from '../../services/ai.js';
import { truncate } from '../../utils/format.js';

export default {
  name: 'ai',
  category: 'ai',
  description: 'Ask the configured AI model a question.',
  usage: '.ai what is a webhook?',
  async execute(ctx) {
    const prompt = ctx.args.join(' ').trim();
    if (!prompt) return ctx.reply(`Usage: ${ctx.settings.prefix}ai <question>`);

    await ctx.reply('🧠 Thinking…');
    const result = await askAI(prompt, { sessionId: ctx.sessionId });
    await ctx.reply(result.ok ? truncate(result.text) : `⚠️ ${result.error}`);
  },
};
