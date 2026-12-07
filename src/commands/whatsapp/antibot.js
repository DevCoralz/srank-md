import { store } from '../../core/store.js';

import { guard } from '../../services/groups.js';

export default {
  name: 'antibot',
  category: 'admin',
  description: 'Toggle deletion of bot messages.',
  usage: '.antibot on|off',
  groupOnly: true,
  async execute(ctx) {
    if (!(await guard(ctx))) return;
    const args = ctx.args || [];
    const settings = store.groupSettings(ctx.chatId);
    if (!settings.automation) settings.automation = {};
    if (!settings.automation.antibot) settings.automation.antibot = { enabled: false };

    const mode = (args[0] || '').toLowerCase();
    if (mode === 'on') {
      settings.automation.antibot.enabled = true;
      store.updateGroup(ctx.chatId, { automation: settings.automation });
      await ctx.reply('✅ Antibot is now ON.');
      return;
    }
    if (mode === 'off') {
      settings.automation.antibot.enabled = false;
      store.updateGroup(ctx.chatId, { automation: settings.automation });
      await ctx.reply('❌ Antibot is now OFF.');
      return;
    }
    await ctx.reply(`Antibot is ${settings.automation.antibot.enabled ? 'ON' : 'OFF'}. Usage: ${ctx.settings.prefix}antibot on|off`);
  },
};
