import { guard } from '../../services/groups.js';

export default {
  name: 'groupinfo',
  category: 'admin',
  description: 'Show group info.',
  usage: '.groupinfo',
  groupOnly: true,
  async execute(ctx) {
    if (!(await guard(ctx))) return;
    const sock = ctx.sock;
    const jid = ctx.chatId;
    const meta = await sock.groupMetadata(jid);
    const participants = meta.participants || [];
    const admins = participants.filter((p) => p.admin).length;
    const owner = meta.owner || 'Unknown';
    const info =
      `🏢 *GROUP INFORMATION*\n` +
      `━━━━━━━━━━━━━━━━━━━━━━\n` +
      `📝 *Name:* ${meta.subject}\n` +
      `🆔 *ID:* ${meta.id}\n` +
      `👑 *Owner:* @${owner.split('@')[0]}\n` +
      `👥 *Members:* ${participants.length}\n` +
      `👮 *Admins:* ${admins}\n` +
      `📅 *Created:* ${new Date(meta.creation * 1000).toLocaleDateString()}\n` +
      `🔒 *Edit Settings:* ${meta.restrict ? 'Admins Only' : 'Everyone'}\n` +
      `💬 *Send Messages:* ${meta.announce ? 'Admins Only' : 'Everyone'}\n` +
      `━━━━━━━━━━━━━━━━━━━━━━\n` +
      `📜 *Description:*\n${meta.desc || 'No description set.'}`;
    const ppUrl = await sock.profilePictureUrl(jid, 'image').catch(() => null);
    if (ppUrl) await sock.sendMessage(jid, { image: { url: ppUrl }, caption: info, mentions: [owner] });
    else await sock.sendMessage(jid, { text: info, mentions: [owner] });
  },
};
