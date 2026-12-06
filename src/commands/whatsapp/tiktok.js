import { downloadMedia } from '../../services/ytdlp.js';
import { firstUrl } from '../../services/media.js';

export default {
  name: 'tiktok',
  aliases: ['tt'],
  category: 'downloads',
  description: 'Download a TikTok video without a watermark where possible.',
  usage: '.tiktok <url>',
  async execute(ctx) {
    const url = firstUrl(ctx.args.join(' '));
    if (!url) return ctx.reply(`Usage: ${ctx.settings.prefix}tiktok <url>`);

    await ctx.reply('⏳ Fetching TikTok video…');
    const { buffer, title } = await downloadMedia(url, { maxHeight: 720 });
    await ctx.sock.sendMessage(
      ctx.chatId,
      { video: buffer, mimetype: 'video/mp4', caption: title },
      { quoted: ctx.message },
    );
  },
};
