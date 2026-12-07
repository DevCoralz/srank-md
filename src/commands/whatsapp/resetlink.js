export default {
  name: 'resetlink',
  category: 'admin',
  description: 'Reset group invite link.',
  usage: '.resetlink',
  groupOnly: true,
  async execute(ctx) {
    const jid = ctx.chatId;
    await ctx.sock.revokeGroupInvite(jid);
    const code = await ctx.sock.groupInviteCode(jid);
    await ctx.reply(`✅ Group invite link reset!\n\n🔗 New Link:\nhttps://chat.whatsapp.com/${code}`);
  },
};
