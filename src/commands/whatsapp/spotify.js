import { sendThumbnailCard } from '../../services/waCard.js';

const API = 'https://api.omegatech.app/api/Search/Spotify';

export default {
  name: 'spotify',
  aliases: ['spotifysong'],
  category: 'downloads',
  description: 'Search Spotify tracks.',
  usage: '.spotify <query>',
  async execute(ctx) {
    const q = ctx.args.join(' ').trim();
    if (!q) return ctx.reply(`Usage: ${ctx.settings.prefix}spotify <query>`);
    await ctx.reply(`🎵 Searching Spotify for *${q}*...`);
    try {
      const res = await fetch(`${API}?query=${encodeURIComponent(q)}&type=tracks&limit=8`);
      const data = await res.json();
      const items = data?.data?.tracks || data?.tracks || data?.data || (Array.isArray(data) ? data : []);
      const list = Array.isArray(items) ? items : [];
      const lines = list.slice(0, 8).map((t, i) => {
        const title = t?.name || t?.title || '?';
        const artist = t?.artists?.[0]?.name || t?.artist || '';
        return `${i + 1}. ${title}${artist ? ' — ' + artist : ''}`;
      });
      const text = lines.length ? `🎵 *Spotify results for ${q}:*\n\n${lines.join('\n')}` : `❌ No Spotify results for *${q}*.`;
      if (await sendThumbnailCard(ctx, text, { title: '🎵 Spotify', body: q })) return;
      await ctx.reply(text);
    } catch (e) {
      await ctx.reply(`❌ Spotify search failed: ${e?.message || 'unknown'}`);
    }
  },
};
