import { sendThumbnailCard } from '../../services/waCard.js';

const API = 'https://api.omegatech.app/api/tools/wallpaper';

export default {
  name: 'wallpaper',
  aliases: ['wp', 'wallpapers'],
  category: 'media',
  description: 'Search wallpapers by keyword.',
  usage: '.wallpaper <query>',
  async execute(ctx) {
    const q = ctx.args.join(' ').trim();
    if (!q) return ctx.reply(`Usage: ${ctx.settings.prefix}wallpaper <query>`);
    await ctx.reply(`🖼️ Searching wallpapers for *${q}*...`);
    try {
      const res = await fetch(`${API}?name=${encodeURIComponent(q)}`);
      const data = await res.json();
      const items = data?.data || data?.results || (Array.isArray(data) ? data : []);
      const first = Array.isArray(items) ? items[0] : items;
      const url = first?.url || first?.image || first?.link || (typeof first === 'string' ? first : null);
      if (url) {
        await ctx.sock.sendMessage(ctx.chatId, { image: { url }, caption: `🖼️ ${q}` }, { quoted: ctx.message });
        return;
      }
      const text = `❌ No wallpapers found for *${q}*.`;
      if (await sendThumbnailCard(ctx, text, { title: '🖼️ Wallpaper', body: q })) return;
      await ctx.reply(text);
    } catch (e) {
      await ctx.reply(`❌ Wallpaper search failed: ${e?.message || 'unknown'}`);
    }
  },
};
