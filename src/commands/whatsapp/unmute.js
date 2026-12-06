import { guard } from '../../services/groups.js';

export default {
  name: 'unmute',
  category: 'admin',
  description: 'Reopen the group for everyone.',
  usage: '.unmute',
  groupOnly: true,
  async execute(ctx) {
    if (!(await guard(ctx))) return;
    await ctx.sock.groupSettingUpdate(ctx.chatId, 'not_announcement');
    await ctx.reply('🔊 Group reopened. Everyone can send messages.');
  },
};
