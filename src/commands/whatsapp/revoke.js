import { guard } from '../../services/groups.js';

export default {
  name: 'revoke',
  category: 'admin',
  description: 'Revoke group invite link.',
  usage: '.revoke',
  groupOnly: true,
  async execute(ctx) {
    if (!(await guard(ctx))) return;
    await ctx.sock.groupRevokeInvite(ctx.chatId);
    await ctx.reply('✅ Invite link revoked.');
  },
};
