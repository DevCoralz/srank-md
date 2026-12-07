import { guard } from '../../services/groups.js';

export default {
  name: 'approveall',
  aliases: ['acceptall', 'approveallrequests'],
  category: 'admin',
  description: 'Approve all pending join requests.',
  usage: '.approveall',
  groupOnly: true,
  async execute(ctx) {
    if (!(await guard(ctx))) return;
    const sock = ctx.sock;
    const jid = ctx.chatId;
    const pending = await sock.groupRequestParticipantsList(jid);
    if (!pending || !pending.length) {
      await ctx.reply('ℹ️ No pending join requests.');
      return;
    }
    const jids = pending.map((p) => p.jid);
    const results = await sock.groupRequestParticipantsUpdate(jid, jids, 'approve');
    const ok = results.filter((r) => r.status === '200').length;
    await ctx.reply(`✅ Approved ${ok}/${pending.length} join requests.`);
  },
};
