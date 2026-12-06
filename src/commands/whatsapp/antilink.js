import { store } from '../../core/store.js';
import { guard } from '../../services/groups.js';

export default {
  name: 'antilink',
  category: 'admin',
  description: 'Delete links from non-admins (on/off).',
  usage: '.antilink on',
  groupOnly: true,
  async execute(ctx) {
    const value = (ctx.args[0] || '').toLowerCase();
    const current = store.groupSettings(ctx.chatId).antilink;

    if (!['on', 'off'].includes(value)) {
      return ctx.reply(`Antilink is ${current ? 'on' : 'off'}. Use ${ctx.settings.prefix}antilink on|off`);
    }

    if (!(await guard(ctx))) return;

    store.updateGroup(ctx.chatId, { antilink: value === 'on' });
    await ctx.reply(`🔗 Antilink is now ${value === 'on' ? 'on — links from non-admins are deleted' : 'off'}.`);
  },
};
