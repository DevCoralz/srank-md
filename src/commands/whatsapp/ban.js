import { resolveTarget, guard, displayTarget } from '../../services/groups.js';
import { store } from '../../core/store.js';

function toJid(input) {
  const num = String(input || '').replace(/[^0-9]/g, '');
  if (num.length < 10) return null;
  return `${num}@s.whatsapp.net`;
}

export default {
  name: 'ban',
  category: 'admin',
  description: 'Ban a user from the group.',
  usage: '.ban @user|number',
  groupOnly: true,
  async execute(ctx) {
    if (!(await guard(ctx))) return;
    const sock = ctx.sock;
    const jid = ctx.chatId;
    let target = resolveTarget(ctx);
    if (!target && (ctx.args || []).length) target = toJid(ctx.args[0]);
    if (!target) throw new Error('Please mention, reply, or provide a number to ban.');

    const meta = await sock.groupMetadata(jid);
    const isAdmin = (meta.participants || []).some((p) => p.id === target && (p.admin === 'admin' || p.admin === 'superadmin'));
    if (isAdmin) throw new Error('Cannot ban a group administrator.');

    const settings = store.groupSettings(jid);
    const blacklist = Array.isArray(settings.blacklist) ? settings.blacklist : [];
    if (blacklist.includes(target)) {
      await sock.sendMessage(jid, { text: `ℹ️ ${displayTarget(target, ctx.sock)} is already banned.`, mentions: [target] });
      return;
    }
    blacklist.push(target);
    store.updateGroup(jid, { blacklist });

    const present = (meta.participants || []).some((p) => p.id === target);
    let kickStatus = '';
    if (present) {
      try {
        await sock.groupParticipantsUpdate(jid, [target], 'remove');
        kickStatus = ' and removed from the group';
      } catch (e) {
        kickStatus = ' (failed to kick)';
      }
    }

    await sock.sendMessage(jid, {
      text: `🚫 *USER BANNED*\n\n${displayTarget(target, ctx.sock)} has been added to the blacklist${kickStatus}.`,
      mentions: [target],
    });
  },
};
