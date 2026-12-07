import { sendThumbnailCard } from '../../services/waCard.js';

const API = 'https://api.omegatech.app/api/download/Deezer';

export default {
  name: 'deezer',
  aliases: ['deezerdl'],
  category: 'downloads',
  description: 'Search & download from Deezer.',
  usage: '.deezer <query>',
  async execute(ctx) {
    const q = ctx.args.join(' ').trim();
    if (!q) return ctx.reply(`Usage: ${ctx.settings.prefix}deezer <query>`);
    await ctx.reply(`🎵 Searching Deezer for *${q}*...`);
    try {
      const res = await fetch(`${API}?query=${encodeURIComponent(q)}`);
      const data = await res.json();
      const items = data?.data || data?.results || (Array.isArray(data) ? data : []);
      const list = Array.isArray(items) ? items : [];
      const lines = list.slice(0, 8).map((t, i) => `${i + 1}. ${t?.title || t?.name || '?'}${t?.artist ? ' — ' + (t.artist?.name || t.artist) : ''}`);
      const text = lines.length ? `🎵 *Deezer results for ${q}:*\n\n${lines.join('\n')}` : `❌ No Deezer results for *${q}*.`;
      if (await sendThumbnailCard(ctx, text, { title: '🎵 Deezer', body: q })) return;
      await ctx.reply(text);
    } catch (e) {
      await ctx.reply(`❌ Deezer search failed: ${e?.message || 'unknown'}`);
    }
  },
};
