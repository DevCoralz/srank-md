import { downloadMedia } from '../../services/ytdlp.js';
import { firstUrl } from '../../services/media.js';

export default {
  name: 'ytmp3',
  category: 'downloads',
  description: 'Download YouTube audio as mp3.',
  usage: '.ytmp3 <url>',
  async execute(ctx) {
    const url = firstUrl(ctx.args.join(' '));
    if (!url) return ctx.reply(`Usage: ${ctx.settings.prefix}ytmp3 <youtube url>`);

    await ctx.reply('⏳ Downloading audio…');
    const { buffer, title } = await downloadMedia(url, { audio: true });
    await ctx.sock.sendMessage(
      ctx.chatId,
      { audio: buffer, mimetype: 'audio/mpeg', fileName: `${title}.mp3` },
      { quoted: ctx.message },
    );
  },
};
