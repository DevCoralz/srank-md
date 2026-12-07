import { store } from '../../core/store.js';

import { guard } from '../../services/groups.js';

export default {
  name: 'antimedia',
  category: 'admin',
  description: 'Toggle automatic media deletion.',
  usage: '.antimedia on|off|1h',
  groupOnly: true,
  async execute(ctx) {
    if (!(await guard(ctx))) return;
    const args = ctx.args || [];
    const input = (args[0] || '').toLowerCase();
    const settings = store.groupSettings(ctx.chatId);
    if (!settings.automation) settings.automation = {};
    if (!settings.automation.antimedia) settings.automation.antimedia = { enabled: false, expiry: null };

    if (!input || input === 'status') {
      await ctx.reply(`Antimedia: ${settings.automation.antimedia.enabled ? 'ON' : 'OFF'}`);
      return;
    }
    if (input === 'on') {
      settings.automation.antimedia.enabled = true;
      settings.automation.antimedia.expiry = null;
      store.updateGroup(ctx.chatId, { automation: settings.automation });
      await ctx.reply('✅ Antimedia activated.');
      return;
    }
    if (input === 'off') {
      settings.automation.antimedia.enabled = false;
      settings.automation.antimedia.expiry = null;
      store.updateGroup(ctx.chatId, { automation: settings.automation });
      await ctx.reply('❌ Antimedia deactivated.');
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
      settings.automation.antimedia.enabled = true;
      settings.automation.antimedia.expiry = Date.now() + ms;
      store.updateGroup(ctx.chatId, { automation: settings.automation });
      await ctx.reply(`✅ Antimedia activated for ${val}${unit}.`);
      return;
    }
    await ctx.reply('Usage: .antimedia on|off|1h');
  },
};
