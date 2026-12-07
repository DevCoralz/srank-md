import { resolveTarget, guard, displayTarget } from '../../services/groups.js';
import { store } from '../../core/store.js';

export default {
  name: 'warn',
  category: 'admin',
  description: 'Warn a user (3 warns = kick).',
  usage: '.warn @user [reason]',
  groupOnly: true,
  async execute(ctx) {
    if (!(await guard(ctx))) return;
    const sock = ctx.sock;
    const jid = ctx.chatId;
    const target = resolveTarget(ctx);
    if (!target) throw new Error('Usage: .warn @user OR reply to their message with .warn');

    const reason = (ctx.args || []).join(' ') || 'No reason specified';
    const settings = store.groupSettings(jid);
    if (!settings.warnings) settings.warnings = {};
    settings.warnings[target] = (settings.warnings[target] || 0) + 1;
    const count = settings.warnings[target];
    store.updateGroup(jid, { warnings: settings.warnings });

    if (count >= 3) {
      try {
        await sock.groupParticipantsUpdate(jid, [target], 'remove');
        delete settings.warnings[target];
        store.updateGroup(jid, { warnings: settings.warnings });
        await sock.sendMessage(jid, { text: `⚠️ ${displayTarget(target, ctx.sock)} has been kicked after 3 warnings.`, mentions: [target] });
        return;
      } catch (e) {
      }
    }

    await sock.sendMessage(jid, {
      text: `⚠️ *Warning issued*\n\nUser: ${displayTarget(target, ctx.sock)}\nReason: ${reason}\nWarnings: ${count}/3`,
      mentions: [target],
    });
  },
};
