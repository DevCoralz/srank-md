import { store } from '../../core/store.js';
import { guard } from '../../services/groups.js';

export default {
  name: 'antitag',
  category: 'admin',
  description: 'Toggle anti mass-mention protection.',
  usage: '.antitag on [warn|kick] | .antitag off',
  groupOnly: true,
  async execute(ctx) {
    if (!(await guard(ctx))) return;
    const args = ctx.args || [];
    const settings = store.groupSettings(ctx.chatId);
    if (!settings.protection) settings.protection = {};
    if (!settings.protection.antitag) settings.protection.antitag = { enabled: false, mode: 'warn' };

    const action = (args[0] || '').toLowerCase();
    if (action === 'on') {
      settings.protection.antitag.enabled = true;
      if (args[1] && ['warn', 'kick'].includes(args[1].toLowerCase())) settings.protection.antitag.mode = args[1].toLowerCase();
      store.updateGroup(ctx.chatId, { protection: settings.protection });
      await ctx.reply(`🏷️ Antitag enabled (${settings.protection.antitag.mode}).`);
      return;
    }
    if (action === 'off') {
      settings.protection.antitag.enabled = false;
      store.updateGroup(ctx.chatId, { protection: settings.protection });
      await ctx.reply('🏷️ Antitag disabled.');
      return;
    }
    await ctx.reply(`Antitag is ${settings.protection.antitag.enabled ? 'on' : 'off'}. Usage: ${ctx.settings.prefix}antitag on [warn|kick] | off`);
  },
};
