import { resolveTarget, guard, displayTarget } from '../../services/groups.js';
import { store } from '../../core/store.js';

function toJid(input) {
  const num = String(input || '').replace(/[^0-9]/g, '');
  if (num.length < 10) return null;
  return `${num}@s.whatsapp.net`;
}

export default {
  name: 'unban',
  category: 'admin',
  description: 'Unban a user.',
  usage: '.unban @user|number',
  groupOnly: true,
  async execute(ctx) {
    if (!(await guard(ctx))) return;
    const sock = ctx.sock;
    const jid = ctx.chatId;
    let target = resolveTarget(ctx);
    if (!target && (ctx.args || []).length) target = toJid(ctx.args[0]);
    if (!target) throw new Error('Please mention, reply, or provide a number to unban.');

    const settings = store.groupSettings(jid);
    const blacklist = Array.isArray(settings.blacklist) ? settings.blacklist : [];
    if (!blacklist.includes(target)) throw new Error('This user is not banned.');

    const next = blacklist.filter((id) => id !== target);
    store.updateGroup(jid, { blacklist: next });

    await sock.sendMessage(jid, {
      text: `✅ ${displayTarget(target, ctx.sock)} has been unbanned.`,
      mentions: [target],
    });
  },
};
