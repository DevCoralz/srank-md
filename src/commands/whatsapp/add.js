import { displayTarget, guard, resolveTarget } from '../../services/groups.js';
import { invalidateGroupCache } from '../../services/antilink.js';

function toJid(input) {
  const raw = String(input || '').trim().replace(/[^0-9]/g, '');
  if (!raw) return null;
  return `${raw}@s.whatsapp.net`;
}

export default {
  name: 'add',
  category: 'admin',
  description: 'Add a member to the group by number.',
  usage: '.add 2348012345678 (or mention/reply)',
  groupOnly: true,
  async execute(ctx) {
    let target = resolveTarget(ctx);
    if (!target && ctx.args && ctx.args.length) {
      target = toJid(ctx.args[0]);
    }
    if (!target) return ctx.reply('Provide a number or mention/reply to a user.');

    if (!(await guard(ctx))) return;

    try {
      await ctx.sock.groupParticipantsUpdate(ctx.chatId, [target], 'add');
      invalidateGroupCache(ctx.chatId);
      await ctx.reply(`➕ Added ${displayTarget(target, ctx.sock)}.`);
    } catch (error) {
      await ctx.reply(`⚠️ Could not add ${displayTarget(target, ctx.sock)}: ${error?.message || error}`);
    }
  },
};
