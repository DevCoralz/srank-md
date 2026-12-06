import { downloadQuoted } from '../../services/media.js';
import { imageToSticker, videoToSticker } from '../../services/convert.js';

export default {
  name: 'sticker',
  aliases: ['s'],
  category: 'media',
  description: 'Turn a replied image or short video into a sticker.',
  usage: '.sticker',
  async execute(ctx) {
    const media = await downloadQuoted(ctx.message);
    if (!media) return ctx.reply('Reply to an image or a short video with .sticker');

    const sticker =
      media.kind === 'image'
        ? await imageToSticker(media.buffer)
        : media.kind === 'video'
          ? await videoToSticker(media.buffer)
          : null;

    if (!sticker) return ctx.reply('Images and short videos can become stickers.');
    await ctx.sock.sendMessage(ctx.chatId, { sticker }, { quoted: ctx.message });
  },
};
