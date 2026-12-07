import { displayTarget, guard, resolveTarget } from '../../services/groups.js';
import { invalidateGroupCache } from '../../services/antilink.js';

export default {
  name: 'demote',
  category: 'admin',
  description: 'Remove admin rights from a member.',
  usage: '.demote @user',
  groupOnly: true,
  async execute(ctx) {
    const target = resolveTarget(ctx);
    if (!target) return ctx.reply('Mention the member or reply to their message.');
    if (!(await guard(ctx))) return;

    await ctx.sock.groupParticipantsUpdate(ctx.chatId, [target], 'demote');
    invalidateGroupCache(ctx.chatId);
    await ctx.reply(`⬇️ ${displayTarget(target, ctx.sock)} is no longer an admin.`);
  },
};
