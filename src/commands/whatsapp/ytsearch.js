import { sendThumbnailCard } from '../../services/waCard.js';

const API = 'https://api.omegatech.app/api/Search/yt-mp3';

export default {
  name: 'ytsearch',
  aliases: ['yts', 'ytfind'],
  category: 'downloads',
  description: 'Search YouTube videos.',
  usage: '.ytsearch <query>',
  async execute(ctx) {
    const q = ctx.args.join(' ').trim();
    if (!q) return ctx.reply(`Usage: ${ctx.settings.prefix}ytsearch <query>`);
    await ctx.reply(`🔍 Searching YouTube for *${q}*...`);
    try {
      const res = await fetch(`${API}?query=${encodeURIComponent(q)}&limit=8`);
      const data = await res.json();
      const items = data?.data || data?.results || (Array.isArray(data) ? data : []);
      const list = Array.isArray(items) ? items : [];
      const lines = list.slice(0, 8).map((v, i) => `${i + 1}. ${v?.title || v?.name || '?'}${v?.duration ? ' (' + v.duration + ')' : ''}`);
      const text = lines.length ? `📺 *YouTube results for ${q}:*\n\n${lines.join('\n')}` : `❌ No YouTube results for *${q}*.`;
      if (await sendThumbnailCard(ctx, text, { title: '📺 YouTube Search', body: q })) return;
      await ctx.reply(text);
    } catch (e) {
      await ctx.reply(`❌ YouTube search failed: ${e?.message || 'unknown'}`);
    }
  },
};
