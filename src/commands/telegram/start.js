import { config } from '../../config/index.js';
import { menuImageBuffer } from '../../services/menuImage.js';
import { escapeHtml, quote, tinyCaps } from '../../utils/tinycaps.js';

const KEYBOARD = {
  inline_keyboard: [
    [
      { text: `🔗 ${tinyCaps('connect')}`, callback_data: '/connect' },
      { text: `📡 ${tinyCaps('sessions')}`, callback_data: '/sessions' },
    ],
    [{ text: `📖 ${tinyCaps('menu')}`, callback_data: '/menu' }],
  ],
};

export default {
  name: 'start',
  category: 'general',
  description: 'Welcome message and quick actions.',
  usage: '/start',
  async execute(ctx) {
    const html = [
      `👋 <b>${tinyCaps(config.botName)}</b>`,
      '',
      quote(
        [
          `👑 ${tinyCaps('owner')} : ${ctx.isOwner ? tinyCaps('you') : tinyCaps(config.ownerName)}`,
          `📱 ${tinyCaps('platform')} : Telegram`,
          `🔗 ${tinyCaps('link whatsapp')} : /connect ${escapeHtml('<number>')}`,
        ].join('\n'),
      ),
      '',
      `<i>${tinyCaps('this is a private bot')}</i>`,
    ].join('\n');

    const image = ctx.bot?.sendPhoto ? await menuImageBuffer() : null;

    if (image) {
      try {
        await ctx.bot.sendPhoto(ctx.chatId, image, {
          caption: html,
          parse_mode: 'HTML',
          reply_markup: KEYBOARD,
        });
        return;
      } catch {
        /* fall back to text */
      }
    }

    await ctx.reply(html, { parse_mode: 'HTML', reply_markup: KEYBOARD });
  },
};
