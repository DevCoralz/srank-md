import { guard } from '../../services/groups.js';

export default {
  name: 'mute',
  category: 'admin',
  description: 'Close the group so only admins can send messages.',
  usage: '.mute',
  groupOnly: true,
  async execute(ctx) {
    if (!(await guard(ctx))) return;
    await ctx.sock.groupSettingUpdate(ctx.chatId, 'announcement');
    await ctx.reply('🔇 Group muted. Only admins can send messages now.');
  },
};
