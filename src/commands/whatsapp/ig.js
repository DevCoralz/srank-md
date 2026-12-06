import { downloadMedia } from '../../services/ytdlp.js';
import { firstUrl } from '../../services/media.js';

export default {
  name: 'ig',
  aliases: ['instagram'],
  category: 'downloads',
  description: 'Download a public Instagram reel or video.',
  usage: '.ig <url>',
  async execute(ctx) {
    const url = firstUrl(ctx.args.join(' '));
    if (!url) return ctx.reply(`Usage: ${ctx.settings.prefix}ig <url>`);

    await ctx.reply('⏳ Fetching Instagram media…');
    const { buffer, title } = await downloadMedia(url, { maxHeight: 720 });
    await ctx.sock.sendMessage(
      ctx.chatId,
      { video: buffer, mimetype: 'video/mp4', caption: title },
      { quoted: ctx.message },
    );
  },
};
