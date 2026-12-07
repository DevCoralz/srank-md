import { guard } from '../../services/groups.js';

export default {
  name: 'tagall',
  category: 'admin',
  description: 'Tag all members of the group.',
  usage: '.tagall [message]',
  groupOnly: true,
  async execute(ctx) {
    if (!(await guard(ctx))) return;
    const sock = ctx.sock;
    const jid = ctx.chatId;
    if (!jid.endsWith('@g.us')) return;

    const meta = await sock.groupMetadata(jid);
    const participants = meta.participants || [];
    const mentions = participants.map((p) => p.id);

    let message = (ctx.args || []).join(' ') || 'Attention everyone!';
    message += '\n\n';
    participants.forEach((p) => {
      message += `@${p.id.split('@')[0]} `;
    });

    await sock.sendMessage(jid, { text: message, mentions });
  },
};
