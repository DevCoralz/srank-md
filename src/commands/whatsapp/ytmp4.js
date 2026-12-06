import { downloadMedia } from '../../services/ytdlp.js';
import { firstUrl } from '../../services/media.js';

export default {
  name: 'ytmp4',
  aliases: ['yt'],
  category: 'downloads',
  description: 'Download a YouTube video (up to 720p).',
  usage: '.ytmp4 <url>',
  async execute(ctx) {
    const url = firstUrl(ctx.args.join(' '));
    if (!url) return ctx.reply(`Usage: ${ctx.settings.prefix}ytmp4 <youtube url>`);

    await ctx.reply('⏳ Downloading video…');
    const { buffer, title } = await downloadMedia(url, { maxHeight: 720 });
    await ctx.sock.sendMessage(
      ctx.chatId,
      { video: buffer, mimetype: 'video/mp4', fileName: `${title}.mp4`, caption: title },
      { quoted: ctx.message },
    );
  },
};
