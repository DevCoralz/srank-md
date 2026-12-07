import { resolveTarget } from '../../services/groups.js';
import { store } from '../../core/store.js';

export default {
  name: 'warnings',
  category: 'admin',
  description: 'Check warning count.',
  usage: '.warnings [@user]',
  groupOnly: true,
  async execute(ctx) {
    const sock = ctx.sock;
    const jid = ctx.chatId;
    const target = resolveTarget(ctx) || ctx.message?.key?.participant || ctx.chatId;
    const settings = store.groupSettings(jid);
    const warnings = settings.warnings || {};
    const count = warnings[target] || 0;
    const max = 3;

    let emoji = '🟢';
    if (count >= 2) emoji = '🔴';
    else if (count >= 1) emoji = '🟡';

    await sock.sendMessage(jid, {
      text: `${emoji} *Warning Status*\n\nUser: @${target.split('@')[0]}\nWarnings: ${count}/${max}\n${count >= max ? '⚠️ User will be kicked on next violation!' : count === 0 ? '✅ Clean record.' : `⚠️ ${max - count} warning(s) remaining before kick.`}`,
      mentions: [target],
    });
  },
};
