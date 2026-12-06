import { downloadQuoted } from '../../services/media.js';
import { toMp3 } from '../../services/convert.js';

export default {
  name: 'tomp3',
  aliases: ['audio'],
  category: 'media',
  description: 'Convert a replied voice note or video to mp3.',
  usage: '.tomp3',
  async execute(ctx) {
    const media = await downloadQuoted(ctx.message);
    if (!media || !['audio', 'video', 'document'].includes(media.kind)) {
      return ctx.reply('Reply to a voice note, audio or video with .tomp3');
    }

    const mp3 = await toMp3(media.buffer, media.mimetype?.includes('mp4') ? 'mp4' : 'ogg');
    await ctx.sock.sendMessage(
      ctx.chatId,
      { audio: mp3, mimetype: 'audio/mpeg', fileName: 'audio.mp3' },
      { quoted: ctx.message },
    );
  },
};
