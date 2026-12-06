import { categoryHtml, menuHtml, menuKeyboard } from '../../services/menu.js';
import { menuImageBuffer } from '../../services/menuImage.js';

export default {
  name: 'menu',
  aliases: ['commands'],
  category: 'general',
  description: 'Menu with category buttons.',
  usage: '/menu [category]',
  async execute(ctx) {
    const category = ctx.args[0] || null;
    const markup = menuKeyboard(ctx);

    if (category) {
      return ctx.reply(categoryHtml(ctx, category), {
        parse_mode: 'HTML',
        reply_markup: markup,
        disable_web_page_preview: true,
      });
    }

    const html = menuHtml(ctx);
    const image = ctx.bot?.sendPhoto ? await menuImageBuffer() : null;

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
