import { commandSummary, CATEGORIES, menuText } from '../../services/menu.js';
import { sendThumbnailCard } from '../../services/waCard.js';

export default {
  name: 'menu',
  aliases: ['commands', 'list'],
  category: 'general',
  description: 'Styled menu grouped by category.',
  usage: '.menu [category]',
  async execute(ctx) {
    const category = ctx.args[0] || null;
    const text = menuText(ctx, category);
    const title = category
      ? CATEGORIES[String(category).toLowerCase()] || undefined
      : undefined;

    // Azula style: the picture rides along as an ad-reply thumbnail, not a photo.
    if (await sendThumbnailCard(ctx, text, { title, body: commandSummary(ctx) })) return;

    await ctx.reply(text);
  },
};
