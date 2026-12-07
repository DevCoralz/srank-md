import { sendThumbnailCard } from '../../services/waCard.js';

const API = 'https://api.omegatech.app/api/ai/wormgpt';

export default {
  name: 'ai',
  aliases: ['chat', 'ask'],
  category: 'ai',
  description: 'Chat with AI.',
  usage: '.ai <question>',
  async execute(ctx) {
    const prompt = ctx.args.join(' ').trim();
    if (!prompt) return ctx.reply(`Usage: ${ctx.settings.prefix}ai <question>`);
    await ctx.reply('🤔 Thinking...');
    try {
      const res = await fetch(`${API}?action=chat&prompt=${encodeURIComponent(prompt)}`);
      const data = await res.json();
      const d = data?.data || data;
      const reply = d?.response || d?.reply || d?.message || d?.text || d?.answer || (typeof d === 'string' ? d : null);
      const text = reply ? String(reply).slice(0, 3800) : '❌ No AI response.';
      if (await sendThumbnailCard(ctx, text, { title: '🤖 AI', body: 'chat' })) return;
      await ctx.reply(text);
    } catch (e) {
      await ctx.reply(`❌ AI chat failed: ${e?.message || 'unknown'}`);
    }
  },
};
