import { menuImageBuffer } from '../../services/menuImage.js';
import { menuText } from '../../services/menu.js';

export default {
  name: 'menu',
  aliases: ['commands', 'list'],
  category: 'general',
  description: 'Styled menu grouped by category.',
  usage: '.menu [category]',
  async execute(ctx) {
    const text = menuText(ctx, ctx.args[0] || null);
    const image = await menuImageBuffer();

    if (ctx.sock?.sendMessage && image) {
      try {
        await ctx.sock.sendMessage(ctx.chatId, { image, caption: text }, { quoted: ctx.message });
        return;
      } catch {
        /* fall back to text */
      }
    }

    await ctx.reply(text);
  },
};
