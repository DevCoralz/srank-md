import { store } from '../../core/store.js';

import { guard } from '../../services/groups.js';

export default {
  name: 'antidelete',
  category: 'admin',
  description: 'Toggle anti-delete.',
  usage: '.antidelete on|off',
  groupOnly: false,
  async execute(ctx) {
    if (!(await guard(ctx))) return;
    const args = ctx.args || [];
    const action = (args[0] || '').toLowerCase();
    const settings = store.groupSettings(ctx.chatId);
    if (!settings.antidelete) settings.antidelete = { enabled: false };

    if (action === 'on') {
      settings.antidelete.enabled = true;
      store.updateGroup(ctx.chatId, { antidelete: settings.antidelete });
      await ctx.reply('✅ Anti-delete enabled.');
      return;
    }
    if (action === 'off') {
      settings.antidelete.enabled = false;
      store.updateGroup(ctx.chatId, { antidelete: settings.antidelete });
      await ctx.reply('❌ Anti-delete disabled.');
      return;
    }
    await ctx.reply(`Anti-delete is ${settings.antidelete.enabled ? 'ON' : 'OFF'}. Usage: ${ctx.settings.prefix}antidelete on|off`);
  },
};
