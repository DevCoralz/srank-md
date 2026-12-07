import { store } from '../../core/store.js';

import { guard } from '../../services/groups.js';

export default {
  name: 'antimention',
  category: 'admin',
  description: 'Toggle anti-mention (status group mention).',
  usage: '.antimention on|off|kick|warn',
  groupOnly: true,
  async execute(ctx) {
    if (!(await guard(ctx))) return;
    const args = ctx.args || [];
    const settings = store.groupSettings(ctx.chatId);
    if (!settings.antimention) settings.antimention = { enabled: false, action: 'warn' };

    const sub = (args[0] || '').toLowerCase();
    if (!sub || sub === 'status') {
      await ctx.reply(`Anti-mention: ${settings.antimention.enabled ? 'ON' : 'OFF'} (action: ${settings.antimention.action})`);
      return;
    }
    if (sub === 'off') {
      settings.antimention.enabled = false;
      store.updateGroup(ctx.chatId, { antimention: settings.antimention });
      await ctx.reply('❌ Anti-mention disabled.');
      return;
    }
    const action = (sub === 'kick' || sub === 'warn') ? sub : (sub === 'on' ? (settings.antimention.action || 'warn') : null);
    if (!action) {
      await ctx.reply('Usage: .antimention on|off|kick|warn');
      return;
    }
    settings.antimention.enabled = true;
    settings.antimention.action = action;
    store.updateGroup(ctx.chatId, { antimention: settings.antimention });
    await ctx.reply(`✅ Anti-mention enabled (action: ${action}).`);
  },
};
