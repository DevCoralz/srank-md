import { sendThumbnailCard } from '../../services/waCard.js';

const API = 'https://api.omegatech.app/api/ai/txt2img';

export default {
  name: 'aiimg',
  aliases: ['imagine', 'genimg', 'text2img'],
  category: 'ai',
  description: 'Generate AI image from a prompt.',
  usage: '.aiimg <prompt>',
  async execute(ctx) {
    const prompt = ctx.args.join(' ').trim();
    if (!prompt) return ctx.reply(`Usage: ${ctx.settings.prefix}aiimg <prompt>`);
    await ctx.reply(`🎨 Generating image for: *${prompt}*...`);
    try {
      const res = await fetch(`${API}?prompt=${encodeURIComponent(prompt)}&model=flux&nologo=true`);
      const data = await res.json();
      const d = data?.data || data;
      const url = d?.url || d?.image || d?.link || (typeof d === 'string' ? d : null);
      if (url) {
        await ctx.sock.sendMessage(ctx.chatId, { image: { url }, caption: `🎨 ${prompt}` }, { quoted: ctx.message });
        return;
      }
      const msg = `❌ Image generation failed: no image URL.`;
      if (await sendThumbnailCard(ctx, msg, { title: '🎨 AI Image', body: 'gen' })) return;
      await ctx.reply(msg);
    } catch (e) {
      await ctx.reply(`❌ AI image failed: ${e?.message || 'unknown'}`);
    }
  },
};
