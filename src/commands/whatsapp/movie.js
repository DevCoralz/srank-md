import { sendThumbnailCard } from '../../services/waCard.js';

const API = 'https://api.omegatech.app/api/movie/cinesubz-search';

export default {
  name: 'movie',
  aliases: ['movies', 'film'],
  category: 'media',
  description: 'Search movies & series.',
  usage: '.movie <title>',
  async execute(ctx) {
    const q = ctx.args.join(' ').trim();
    if (!q) return ctx.reply(`Usage: ${ctx.settings.prefix}movie <title>`);
    await ctx.reply(`🎬 Searching movies for *${q}*...`);
    try {
      const res = await fetch(`${API}?query=${encodeURIComponent(q)}`);
      const data = await res.json();
      const items = data?.data || data?.results || (Array.isArray(data) ? data : []);
      const lines = (Array.isArray(items) ? items : []).slice(0, 10).map((m, i) => {
        const title = m?.title || m?.name || '?';
        const year = m?.year || m?.release || '';
        return `${i + 1}. ${title}${year ? ' (' + year + ')' : ''}`;
      });
      const text = lines.length ? `🎬 *Results for ${q}:*\n\n${lines.join('\n')}` : `❌ No movies found for *${q}*.`;
      if (await sendThumbnailCard(ctx, text, { title: '🎬 Movies', body: q })) return;
      await ctx.reply(text);
    } catch (e) {
      await ctx.reply(`❌ Movie search failed: ${e?.message || 'unknown'}`);
    }
  },
};
