import { config } from '../../config/index.js';
import { sendThumbnailCard } from '../../services/waCard.js';
import { card, categoryRows } from '../../services/menu.js';
import { tinyCaps } from '../../utils/tinycaps.js';

export default {
  name: 'owner',
  aliases: ['creator', 'dev', 'botowner'],
  category: 'general',
  description: "Show the owner's contact card.",
  usage: '.owner',
  async execute(ctx) {
    const owners = config.whatsapp.owners;
    const primary = owners[0];
    // `owner` has no category command of its own, so `.owner` doubles as the
    // owner-category listing (mode, prefix, restart) plus the contact card.
    const commands = categoryRows(ctx, 'whatsapp', 'owner');
    const caption = [
      card('whatsapp', `👑 ${tinyCaps('owner')}`, [
        `👤 ${tinyCaps('name')} : ${config.ownerName}`,
        `💬 ${tinyCaps('telegram')} : ${config.ownerTelegram}`,
        primary ? `📱 ${tinyCaps('whatsapp')} : +${primary}` : `📱 ${tinyCaps('whatsapp')} : ${tinyCaps('this account')}`,
      ]),
      ...(commands.length ? ['', card('whatsapp', `⚙️ ${tinyCaps('commands')}`, commands)] : []),
      '',
      `⚡ ${tinyCaps('powered by')} ${config.ownerTelegram}`,
    ].join('\n');

    // Same thumbnail card as the menu instead of a full photo attachment.
    if (!(await sendThumbnailCard(ctx, caption, { title: `👑 ${tinyCaps('owner')}` }))) {
      await ctx.reply(caption);
    }

    // Real vCard so tapping it opens a chat with the developer, not the bot.
    if (primary && ctx.sock?.sendMessage) {
      const vcard = ['BEGIN:VCARD', 'VERSION:3.0', `FN:${config.ownerName}`, `TEL;waid=${primary}:${primary}`, 'END:VCARD'].join('\n');
      try {
        await ctx.sock.sendMessage(
          ctx.chatId,
          { contacts: { displayName: config.ownerName, contacts: [{ vcard }] } },
          { quoted: ctx.message },
        );
      } catch {
        /* contact cards can fail on some clients; the caption already has the number */
      }
    }
  },
};
