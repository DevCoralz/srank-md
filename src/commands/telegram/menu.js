import { menuHtml, menuKeyboard } from '../../services/menu.js';
import { menuThumbnail } from '../../services/menuImage.js';

export default {
  name: 'menu',
  aliases: ['commands'],
  category: 'general',
  description: 'Menu with category buttons.',
  usage: '/menu',
  async execute(ctx) {
    const markup = menuKeyboard(ctx);
    const html = menuHtml(ctx);
    const image = ctx.bot?.sendPhoto ? await menuThumbnail() : null;

    if (image) {
      try {
        await ctx.bot.sendPhoto(ctx.chatId, image, {
          caption: html,
          parse_mode: 'HTML',
          reply_markup: markup,
        });
        return;
      } catch {
        /* fall back to text */
      }
    }

    await ctx.reply(html, { parse_mode: 'HTML', reply_markup: markup, disable_web_page_preview: true });
  },
};
