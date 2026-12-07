import { store } from '../../core/store.js';

import { guard } from '../../services/groups.js';

export default {
  name: 'raid',
  category: 'admin',
  description: 'Toggle raid shield.',
  usage: '.raid on|off',
  groupOnly: true,
  async execute(ctx) {
    if (!(await guard(ctx))) return;
    const args = ctx.args || [];
    const action = (args[0] || '').toLowerCase();
    if (!['on', 'off'].includes(action)) throw new Error('Usage: .raid on | .raid off');

    const settings = store.groupSettings(ctx.chatId);
    if (!settings.protection) settings.protection = {};
    settings.protection.raidEnabled = action === 'on';
    if (!settings.protection.joinHistory) settings.protection.joinHistory = [];
    if (action === 'off') settings.protection.joinHistory = [];
    store.updateGroup(ctx.chatId, { protection: settings.protection });

    if (action === 'on') await ctx.reply('🛡️ Raid shield enabled.');
    else await ctx.reply('🔓 Raid shield disabled.');
  },
};
