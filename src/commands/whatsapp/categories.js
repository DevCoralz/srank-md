import { CATEGORIES, categoryCard, categoryIndexCard, commandSummary } from '../../services/menu.js';
import { sendButtonCard, sendThumbnailCard } from '../../services/waCard.js';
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
    const buttons = [
      { id: `${ctx.prefix}menu`, text: `🏠 ${tinyCaps('menu')}` },
      { id: `${ctx.prefix}categories`, text: `📂 ${tinyCaps('categories')}` },
    ];

    // Azula's topup button payload: a thumbnail card with tappable reply buttons.
    if (await sendButtonCard(ctx, text, buttons, { title, body: commandSummary(ctx) })) return;
    if (await sendThumbnailCard(ctx, text, { title, body: commandSummary(ctx) })) return;

    await ctx.reply(text);
  },
};
