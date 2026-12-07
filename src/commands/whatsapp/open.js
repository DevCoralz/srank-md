import { guard } from '../../services/groups.js';

export default {
  name: 'open',
  category: 'admin',
  description: 'Open group (everyone can send).',
  usage: '.open',
  groupOnly: true,
  async execute(ctx) {
    if (!(await guard(ctx))) return;
    await ctx.sock.groupSettingUpdate(ctx.chatId, 'not_announcement');
    await ctx.reply('🔓 Group opened. Everyone can send messages.');
  },
};
