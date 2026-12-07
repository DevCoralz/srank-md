import { sendThumbnailCard } from '../../services/waCard.js';
import { firstUrl } from '../../services/media.js';

const API = 'https://api.omegatech.app/api/Search/tiktok';

export default {
  name: 'tiktok',
  aliases: ['tt', 'tiktokdl'],
  category: 'downloads',
  description: 'Download a TikTok video.',
  usage: '.tiktok <url>',
  async execute(ctx) {
    const url = firstUrl(ctx.args.join(' '));
    if (!url) return ctx.reply(`Usage: ${ctx.settings.prefix}tiktok <url>`);
    await ctx.reply('⏳ Fetching TikTok video...');
    try {
      const res = await fetch(`${API}?action=fetch&input=${encodeURIComponent(url)}&mode=profile`);
      const data = await res.json();
      const d = data?.data || data;
      const videoUrl = d?.video || d?.download || d?.url || d?.videoUrl;
      if (videoUrl) {
        await ctx.sock.sendMessage(ctx.chatId, { video: { url: videoUrl }, caption: '🎵 TikTok' }, { quoted: ctx.message });
        return;
      }
      const msg = '❌ Could not extract TikTok video.';
      if (await sendThumbnailCard(ctx, msg, { title: '🎵 TikTok', body: 'download' })) return;
      await ctx.reply(msg);
    } catch (e) {
      await ctx.reply(`❌ TikTok download failed: ${e?.message || 'unknown'}`);
    }
  },
};
