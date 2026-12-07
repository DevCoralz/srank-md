import { displayTarget, guard, resolveTarget } from '../../services/groups.js';
import { invalidateGroupCache } from '../../services/antilink.js';

export default {
  name: 'kick',
  category: 'admin',
  description: 'Remove a member (mention or reply to them).',
  usage: '.kick @user',
  groupOnly: true,
  async execute(ctx) {
    const target = resolveTarget(ctx);
    if (!target) return ctx.reply('Mention the member or reply to their message.');
    if (!(await guard(ctx))) return;

    await ctx.sock.groupParticipantsUpdate(ctx.chatId, [target], 'remove');
    invalidateGroupCache(ctx.chatId);
    await ctx.reply(`👢 Removed ${displayTarget(target, ctx.sock)}.`);
  },
};
