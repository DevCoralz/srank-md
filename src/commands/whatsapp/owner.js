import { config } from '../../config/index.js';
import { store } from '../../core/store.js';

export default {
  name: 'owner',
  category: 'general',
  description: 'Show who runs this bot.',
  usage: '.owner',
  async execute(ctx) {
    const owners = config.whatsapp.owners;
    await ctx.reply(
      [
        `*${config.botName}*`,
        '',
        `owner : ${config.ownerName}`,
        owners.length ? `numbers : ${owners.map((n) => `+${n}`).join(', ')}` : 'numbers : the linked account itself',
        `telegram owner id : ${store.telegramOwnerId || 'not claimed yet'}`,
      ].join('\n'),
    );
  },
};
