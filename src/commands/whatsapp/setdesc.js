import { guard } from '../../services/groups.js';

export default {
  name: 'setdesc',
  category: 'admin',
  description: 'Set group description.',
  usage: '.setdesc <new description>',
  groupOnly: true,
  async execute(ctx) {
    if (!(await guard(ctx))) return;
    const jid = ctx.chatId;
    if (!(ctx.args || []).length) throw new Error('Usage: .setdesc <new description>');
    const desc = ctx.args.join(' ');
    await ctx.sock.groupUpdateDescription(jid, desc);
    await ctx.reply('✅ Group description updated.');
  },
};
