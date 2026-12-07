import { CATEGORIES, categoryCard, categoryIndexCard, commandSummary } from '../../services/menu.js';
import { sendThumbnailCard } from '../../services/waCard.js';
import { tinyCaps } from '../../utils/tinycaps.js';

/**
 * One command per category, exactly as Azula does it: `.downloads`, `.media`,
 * `.admin`, `.tools`, `.general`. `ai`, `owner` and `stats` already exist as
 * real commands, so their name is left alone and `.menu <category>` is gone.
 */
const ALIASES = ['general', 'media', 'downloads', 'admin', 'tools'];

export default {
  name: 'categories',
  aliases: ALIASES,
  category: 'general',
  description: "Every category, or one category's commands.",
  usage: '.downloads',
  async execute(ctx) {
    const key = String(ctx.command || '').toLowerCase();
    const scoped = ALIASES.includes(key);
    const text = scoped ? categoryCard(ctx, 'whatsapp', key) : categoryIndexCard(ctx, 'whatsapp');
    const title = scoped ? CATEGORIES[key] : `📂 ${tinyCaps('categories')}`;
    // Thumbnail card, same as .menu — reliable on personal WhatsApp accounts.
    if (await sendThumbnailCard(ctx, text, { title, body: commandSummary(ctx) })) return;

    await ctx.reply(text);
  },
};
