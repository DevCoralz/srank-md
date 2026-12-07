import { displayTarget, guard, resolveTarget } from '../../services/groups.js';
import { invalidateGroupCache } from '../../services/antilink.js';

export default {
  name: 'promote',
  category: 'admin',
  description: 'Make a member a group admin.',
  usage: '.promote @user',
  groupOnly: true,
  async execute(ctx) {
    const target = resolveTarget(ctx);
    if (!target) return ctx.reply('Mention the member or reply to their message.');
    if (!(await guard(ctx))) return;

    await ctx.sock.groupParticipantsUpdate(ctx.chatId, [target], 'promote');
    invalidateGroupCache(ctx.chatId);
    await ctx.reply(`⬆️ ${displayTarget(target, ctx.sock)} is now an admin.`);
  },
};
