import { guard } from '../../services/groups.js';

export default {
  name: 'close',
  category: 'admin',
  description: 'Close group (only admins can send).',
  usage: '.close',
  groupOnly: true,
  async execute(ctx) {
    if (!(await guard(ctx))) return;
    await ctx.sock.groupSettingUpdate(ctx.chatId, 'announcement');
    await ctx.reply('🔒 Group closed. Only admins can send messages.');
  },
};
