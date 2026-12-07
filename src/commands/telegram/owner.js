import { config } from '../../config/index.js';
import { menuImageBuffer } from '../../services/menuImage.js';
import { card } from '../../services/menu.js';
import { escapeHtml, tinyCaps } from '../../utils/tinycaps.js';

const handle = () => String(config.ownerTelegram || '').replace(/^@/, '');

export default {
  name: 'owner',
  aliases: ['creator', 'dev'],
  category: 'general',
  description: "Show the owner's contact.",
  usage: '/owner',
  async execute(ctx) {
    const rows = [
      `👤 ${tinyCaps('name')} : ${escapeHtml(tinyCaps(config.ownerName))}`,
      `💬 ${tinyCaps('telegram')} : ${escapeHtml(config.ownerTelegram)}`,
    ];
    if (config.whatsapp.owners[0]) {
      rows.push(`📱 ${tinyCaps('whatsapp')} : +${config.whatsapp.owners[0]}`);
    }

    const html = [
      card('telegram', `👑 ${tinyCaps('owner')}`, rows),
      '',
      `⚡ ${tinyCaps('powered by')} ${escapeHtml(config.ownerTelegram)}`,
    ].join('\n');

    const buttons = [];
    if (handle()) buttons.push([{ text: `💬 ${tinyCaps('message owner')}`, url: `https://t.me/${handle()}` }]);
    if (config.whatsapp.owners[0]) {
      buttons.push([{ text: `📱 ${tinyCaps('whatsapp')}`, url: `https://wa.me/${config.whatsapp.owners[0]}` }]);
    }
    const replyMarkup = buttons.length ? { inline_keyboard: buttons } : undefined;

    const image = await menuImageBuffer();
    if (image && ctx.bot?.sendPhoto) {
      try {
        await ctx.bot.sendPhoto(ctx.chatId, image, {
          caption: html,
          parse_mode: 'HTML',
          reply_markup: replyMarkup,
        });
        return;
      } catch {
        /* fall back to text */
      }
    }

    await ctx.reply(html, { parse_mode: 'HTML', reply_markup: replyMarkup, disable_web_page_preview: true });
  },
};
