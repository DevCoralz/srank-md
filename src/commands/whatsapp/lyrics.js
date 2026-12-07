import { sendThumbnailCard } from '../../services/waCard.js';

const API = 'https://api.omegatech.app/api/tools/lyrics';

export default {
  name: 'lyrics',
  aliases: ['lyric'],
  category: 'media',
  description: 'Search and fetch song lyrics.',
  usage: '.lyrics <song or artist>',
  async execute(ctx) {
    const query = ctx.args.join(' ').trim();
    if (!query) return ctx.reply(`Usage: ${ctx.settings.prefix}lyrics <song>`);
    await ctx.reply(`🎤 Searching lyrics for *${query}*...`);
    try {
      const res = await fetch(`${API}?query=${encodeURIComponent(query)}`);
      const data = await res.json();
      const d = data?.data || data;
      const title = d?.title || d?.song || query;
      const artist = d?.artist || '';
      const lyrics = d?.lyrics || d?.text || '';
      const text = `🎵 *${title}*${artist ? ' — ' + artist : ''}\n\n${String(lyrics).slice(0, 3500)}`;
      if (await sendThumbnailCard(ctx, text, { title: '🎤 Lyrics', body: title })) return;
      await ctx.reply(text);
    } catch (e) {
      await ctx.reply(`❌ Lyrics lookup failed: ${e?.message || 'unknown'}`);
    }
  },
};
