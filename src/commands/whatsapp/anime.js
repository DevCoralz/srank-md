import { sendThumbnailCard } from '../../services/waCard.js';

const API = 'https://api.omegatech.app/api/Anime/Oplovers';

export default {
  name: 'anime',
  aliases: ['animelist'],
  category: 'media',
  description: 'Search & browse anime.',
  usage: '.anime <title>',
  async execute(ctx) {
    const q = ctx.args.join(' ').trim();
    if (!q) return ctx.reply(`Usage: ${ctx.settings.prefix}anime <title>`);
    await ctx.reply(`🔍 Searching anime for *${q}*...`);
    try {
      const res = await fetch(`${API}?search=${encodeURIComponent(q)}`);
      const data = await res.json();
      const items = data?.data || data?.results || (Array.isArray(data) ? data : []);
      const lines = (Array.isArray(items) ? items : []).slice(0, 10).map((a, i) => `${i + 1}. ${a?.title || a?.name || '?'}`);
      const text = lines.length ? `📺 *Anime results for ${q}:*\n\n${lines.join('\n')}` : `❌ No anime found for *${q}*.`;
      if (await sendThumbnailCard(ctx, text, { title: '📺 Anime', body: q })) return;
      await ctx.reply(text);
    } catch (e) {
      await ctx.reply(`❌ Anime search failed: ${e?.message || 'unknown'}`);
    }
  },
};
