import { sendThumbnailCard } from '../../services/waCard.js';
import { firstUrl } from '../../services/media.js';

const API = 'https://api.omegatech.app/api/download/twitter';

export default {
  name: 'twitter',
  aliases: ['x', 'xdl', 'twitterdl'],
  category: 'downloads',
  description: 'Download video from X/Twitter.',
  usage: '.twitter <url>',
  async execute(ctx) {
    const url = firstUrl(ctx.args.join(' '));
    if (!url) return ctx.reply(`Usage: ${ctx.settings.prefix}twitter <url>`);
    await ctx.reply('⏳ Fetching X/Twitter media...');
    try {
      const res = await fetch(`${API}?url=${encodeURIComponent(url)}`);
      const data = await res.json();
      const d = data?.data || data;
      const videoUrl = d?.video || d?.download || d?.url || d?.media;
      if (videoUrl) {
        await ctx.sock.sendMessage(ctx.chatId, { video: { url: videoUrl }, caption: '🐦 X/Twitter' }, { quoted: ctx.message });
        return;
      }
      const msg = '❌ Could not extract X/Twitter media.';
      if (await sendThumbnailCard(ctx, msg, { title: '🐦 X/Twitter', body: 'download' })) return;
      await ctx.reply(msg);
    } catch (e) {
      await ctx.reply(`❌ X/Twitter download failed: ${e?.message || 'unknown'}`);
    }
  },
};
