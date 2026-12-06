import { downloadQuoted } from '../../services/media.js';
import { toPng } from '../../services/convert.js';

export default {
  name: 'toimg',
  category: 'media',
  description: 'Convert a replied sticker into a PNG image.',
  usage: '.toimg',
  async execute(ctx) {
    const media = await downloadQuoted(ctx.message);
    if (!media || !['sticker', 'image'].includes(media.kind)) {
      return ctx.reply('Reply to a sticker (or image) with .toimg');
    }

    const png = await toPng(media.buffer);
    await ctx.sock.sendMessage(ctx.chatId, { image: png }, { quoted: ctx.message });
  },
};
