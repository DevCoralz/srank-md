import { resolveTarget, guard } from '../../services/groups.js';
import { store } from '../../core/store.js';

function toJid(input) {
  const num = String(input || '').replace(/[^0-9]/g, '');
  if (!num) return null;
  return `${num}@s.whatsapp.net`;
}

export default {
  name: 'unmutemember',
  category: 'admin',
  description: 'Unmute a member.',
  usage: '.unmutemember @user|number',
  groupOnly: true,
  async execute(ctx) {
    const sock = ctx.sock;
    const jid = ctx.chatId;
    if (!(await guard(ctx))) return;
    let target = resolveTarget(ctx);
    if (!target && (ctx.args || []).length) target = toJid(ctx.args[0]);
    if (!target) throw new Error('Please mention or reply to a member, or provide a number.');

    target = `${target.split('@')[0]}@s.whatsapp.net`;
    const settings = store.groupSettings(jid);
    const muted = Array.isArray(settings.mutedMembers) ? settings.mutedMembers : [];
    if (!muted.includes(target)) {
      await ctx.reply(`@${target.split('@')[0]} is not muted.`);
      return;
    }
    const next = muted.filter((m) => m !== target);
    store.updateGroup(jid, { mutedMembers: next });

    await sock.sendMessage(jid, {
      text: `@${target.split('@')[0]} has been unmuted.`,
      mentions: [target],
    });
  },
};
