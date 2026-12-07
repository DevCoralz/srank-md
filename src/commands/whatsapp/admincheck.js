import { normalizeJidToNumber, guard } from '../../services/groups.js';

export default {
  name: 'admincheck',
  category: 'admin',
  description: 'List group admins.',
  usage: '.admincheck',
  groupOnly: true,
  async execute(ctx) {
    if (!(await guard(ctx))) return;
    const sock = ctx.sock;
    const jid = ctx.chatId;
    const meta = await sock.groupMetadata(jid);
    const admins = (meta.participants || []).filter((p) => p.admin === 'admin' || p.admin === 'superadmin');

    if (admins.length === 0) {
      await ctx.reply('👑 *Group Admins:*\n\nNo admins found (only the group creator).');
      return;
    }

    let list = '👑 *Group Admins:*\n\n';
    admins.forEach((admin, i) => {
      list += `${i + 1}. @${admin.id.split('@')[0]}\n`;
    });
    await sock.sendMessage(jid, { text: list, mentions: admins.map((a) => a.id) });
  },
};
