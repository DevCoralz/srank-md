import { guard } from '../../services/groups.js';

export default {
  name: 'hidetag',
  category: 'admin',
  description: 'Tag all members silently.',
  usage: '.hidetag [message]',
  groupOnly: true,
  async execute(ctx) {
    if (!(await guard(ctx))) return;
    const sock = ctx.sock;
    const jid = ctx.chatId;
    if (!jid.endsWith('@g.us')) return;

    const meta = await sock.groupMetadata(jid);
    const mentions = (meta.participants || []).map((p) => p.id);
    const message = (ctx.args || []).join(' ') || '';

    await sock.sendMessage(jid, { text: message, mentions });
  },
};
