import { commandSummary, menuText } from '../../services/menu.js';
import { sendThumbnailCard } from '../../services/waCard.js';

export default {
  name: 'menu',
  aliases: ['commands', 'list'],
  category: 'general',
  description: 'Styled menu grouped by category.',
  usage: '.menu',
  async execute(ctx) {
    const text = menuText(ctx);

    // Azula style: the picture rides along as an ad-reply thumbnail, not a photo.
    if (await sendThumbnailCard(ctx, text, { body: commandSummary(ctx) })) return;

    await ctx.reply(text);
  },
};
