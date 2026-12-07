import { store } from '../../core/store.js';

import { guard } from '../../services/groups.js';

export default {
  name: 'antipromote',
  category: 'admin',
  description: 'Toggle anti-promote protection.',
  usage: '.antipromote on [demote|kick] | .antipromote off',
  groupOnly: true,
  async execute(ctx) {
    if (!(await guard(ctx))) return;
    const args = ctx.args || [];
    const settings = store.groupSettings(ctx.chatId);
    if (!settings.protection) settings.protection = {};
    if (!settings.protection.antipromote) settings.protection.antipromote = { enabled: false, mode: 'demote' };

    const action = (args[0] || '').toLowerCase();
    if (action === 'on') {
      settings.protection.antipromote.enabled = true;
      if (args[1] && ['demote', 'kick'].includes(args[1].toLowerCase())) settings.protection.antipromote.mode = args[1].toLowerCase();
      store.updateGroup(ctx.chatId, { protection: settings.protection });
      await ctx.reply(`🛡️ Antipromote enabled (mode: ${settings.protection.antipromote.mode}).`);
      return;
    }
    if (action === 'off') {
      settings.protection.antipromote.enabled = false;
      store.updateGroup(ctx.chatId, { protection: settings.protection });
      await ctx.reply('🛡️ Antipromote disabled.');
      return;
    }
    await ctx.reply(`Antipromote is ${settings.protection.antipromote.enabled ? 'on' : 'off'}. Usage: ${ctx.settings.prefix}antipromote on [demote|kick] | off`);
  },
};
