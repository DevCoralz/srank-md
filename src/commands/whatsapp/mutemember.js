import { resolveTarget, guard } from '../../services/groups.js';
import { store } from '../../core/store.js';

function toJid(input) {
  const num = String(input || '').replace(/[^0-9]/g, '');
  if (!num) return null;
  return `${num}@s.whatsapp.net`;
}

export default {
  name: 'mutemember',
  category: 'admin',
  description: 'Mute a member (their messages will be deleted).',
  usage: '.mutemember @user|number',
  groupOnly: true,
  async execute(ctx) {
    const sock = ctx.sock;
    const jid = ctx.chatId;
    if (!(await guard(ctx))) return;
    let target = resolveTarget(ctx);
    if (!target && (ctx.args || []).length) target = toJid(ctx.args[0]);
    if (!target) throw new Error('Please mention or reply to a member, or provide a number.');

    target = `${target.split('@')[0]}@s.whatsapp.net`;
    const botJid = (sock.user?.id || '').split(':')[0] + '@s.whatsapp.net';
    if (target === botJid) throw new Error('I cannot mute myself.');
    if (target === `${ctx.userId}@s.whatsapp.net`) throw new Error('You cannot mute yourself.');

    const settings = store.groupSettings(jid);
    const muted = Array.isArray(settings.mutedMembers) ? settings.mutedMembers : [];
    if (muted.includes(target)) {
      await ctx.reply(`@${target.split('@')[0]} is already muted.`);
      return;
    }
    muted.push(target);
    store.updateGroup(jid, { mutedMembers: muted });

    await sock.sendMessage(jid, {
      text: `@${target.split('@')[0]} has been muted. Their messages will be deleted.`,
      mentions: [target],
    });
  },
};
