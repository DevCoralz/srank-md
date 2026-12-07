import { store } from '../../core/store.js';

import { guard } from '../../services/groups.js';

export default {
  name: 'antigroupmention',
  aliases: ['antiall', 'antieveryone'],
  category: 'admin',
  description: 'Toggle deletion of group-wide mentions.',
  usage: '.antigroupmention on|off|1h',
  groupOnly: true,
  async execute(ctx) {
    if (!(await guard(ctx))) return;
    const args = ctx.args || [];
    const input = (args[0] || '').toLowerCase();
    const settings = store.groupSettings(ctx.chatId);
    if (!settings.automation) settings.automation = {};
    if (!settings.automation.antigroupmention) settings.automation.antigroupmention = { enabled: false, expiry: null };

    if (!input || input === 'status') {
      await ctx.reply(`Antigroupmention: ${settings.automation.antigroupmention.enabled ? 'ON' : 'OFF'}`);
      return;
    }
    if (input === 'on') {
      settings.automation.antigroupmention.enabled = true;
      settings.automation.antigroupmention.expiry = null;
      store.updateGroup(ctx.chatId, { automation: settings.automation });
      await ctx.reply('✅ Antigroupmention activated.');
      return;
    }
    if (input === 'off') {
      settings.automation.antigroupmention.enabled = false;
      settings.automation.antigroupmention.expiry = null;
      store.updateGroup(ctx.chatId, { automation: settings.automation });
      await ctx.reply('❌ Antigroupmention deactivated.');
      return;
    }
    const m = input.match(/^(\d+)([hms])$/);
    if (m) {
      const val = parseInt(m[1]);
      const unit = m[2];
      let ms = 0;
      if (unit === 'h') ms = val * 3600000;
      else if (unit === 'm') ms = val * 60000;
      else if (unit === 's') ms = val * 1000;
      settings.automation.antigroupmention.enabled = true;
      settings.automation.antigroupmention.expiry = Date.now() + ms;
      store.updateGroup(ctx.chatId, { automation: settings.automation });
      await ctx.reply(`✅ Antigroupmention activated for ${val}${unit}.`);
      return;
    }
    await ctx.reply('Usage: .antigroupmention on|off|1h');
  },
};
