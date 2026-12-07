import { resolveTarget, guard, displayTarget } from '../../services/groups.js';
import { store } from '../../core/store.js';

export default {
  name: 'clearwarnings',
  aliases: ['resetwarn', 'resetwarning', 'unwarn', 'delwarn'],
  category: 'admin',
  description: 'Clear warnings for a user.',
  usage: '.clearwarnings @user',
  groupOnly: true,
  async execute(ctx) {
    if (!(await guard(ctx))) return;
    const sock = ctx.sock;
    const jid = ctx.chatId;
    const target = resolveTarget(ctx);
    if (!target) throw new Error('Usage: .clearwarnings @user OR reply to their message');

    const settings = store.groupSettings(jid);
    const warnings = settings.warnings || {};
    const prev = warnings[target] || 0;
    delete warnings[target];
    store.updateGroup(jid, { warnings });

    await sock.sendMessage(jid, {
      text: `✅ Cleared ${prev} warning(s) for ${displayTarget(target, ctx.sock)}.`,
      mentions: [target],
    });
  },
};
