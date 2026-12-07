import { categoryCard, categoryIndexCard, menuKeyboard } from '../../services/menu.js';
import { menuThumbnail } from '../../services/menuImage.js';

/** Categories that have no command of their own on Telegram yet. */
const ALIASES = ['general', 'session', 'tools'];

export default {
  name: 'categories',
  aliases: ALIASES,
  category: 'general',
  description: "Every category, or one category's commands.",
  usage: '/categories',
  async execute(ctx) {
    const key = String(ctx.command || '').toLowerCase();
    const scoped = ALIASES.includes(key);
    const html = scoped ? categoryCard(ctx, 'telegram', key) : categoryIndexCard(ctx, 'telegram');
    const markup = menuKeyboard(ctx);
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
