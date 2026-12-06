import fs from 'node:fs';
import { config } from '../../config/index.js';
import { categoryHtml, menuHtml, menuKeyboard } from '../../services/menu.js';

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

    if (ctx.bot?.sendPhoto && fs.existsSync(config.menuImage)) {
      try {
        await ctx.bot.sendPhoto(ctx.chatId, config.menuImage, {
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
