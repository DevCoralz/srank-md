import fs from 'node:fs';
import { config } from '../../config/index.js';
import { menuText } from '../../services/menu.js';

export default {
  name: 'menu',
  aliases: ['commands', 'list'],
  category: 'general',
  description: 'Styled menu grouped by category.',
  usage: '.menu [category]',
  async execute(ctx) {
    const text = menuText(ctx, ctx.args[0] || null);
    const image = config.menuImage;

    if (ctx.sock?.sendMessage && fs.existsSync(image)) {
      try {
        await ctx.sock.sendMessage(
          ctx.chatId,
          { image: fs.readFileSync(image), caption: text },
          { quoted: ctx.message },
        );
        return;
      } catch {
        /* fall back to text */
      }
    }

    await ctx.reply(text);
  },
};
