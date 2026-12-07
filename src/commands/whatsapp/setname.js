import { guard } from '../../services/groups.js';

export default {
  name: 'setname',
  category: 'admin',
  description: 'Set group name.',
  usage: '.setname <new name>',
  groupOnly: true,
  async execute(ctx) {
    if (!(await guard(ctx))) return;
    const jid = ctx.chatId;
    if (!(ctx.args || []).length) throw new Error('Usage: .setname <new name>');
    const name = ctx.args.join(' ');
    await ctx.sock.groupUpdateSubject(jid, name);
    await ctx.reply('✅ Group name updated.');
  },
};
