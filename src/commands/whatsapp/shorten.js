import { sendThumbnailCard } from '../../services/waCard.js';

const API = 'https://api.omegatech.app/api/tools/tinube';

export default {
  name: 'shorten',
  aliases: ['shorturl', 'tinyurl'],
  category: 'tools',
  description: 'Shorten a long URL.',
  usage: '.shorten <url>',
  async execute(ctx) {
    const url = (ctx.args[0] || '').trim();
    if (!url) return ctx.reply(`Usage: ${ctx.settings.prefix}shorten <url>`);
    try {
      const res = await fetch(`${API}?url=${encodeURIComponent(url)}`);
      const data = await res.json();
      const short = data?.data?.short || data?.short || data?.url || data?.result;
      const text = short ? `🔗 *Short URL:*\n${short}` : `❌ Could not shorten.`;
      if (await sendThumbnailCard(ctx, text, { title: '🔗 Shortener', body: url.slice(0, 40) })) return;
      await ctx.reply(text);
    } catch (e) {
      await ctx.reply(`❌ Shorten failed: ${e?.message || 'unknown'}`);
    }
  },
};
