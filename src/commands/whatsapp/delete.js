import { guard } from '../../services/groups.js';

export default {
  name: 'delete',
  category: 'admin',
  description: 'Delete a replied message.',
  usage: '.delete (reply)',
  groupOnly: true,
  async execute(ctx) {
    if (!(await guard(ctx))) return;
    const jid = ctx.chatId;
    const info = ctx.message?.message?.extendedTextMessage?.contextInfo || {};
    const quotedKey = info.stanzaId;
    const quotedParticipant = info.participant;
    if (!quotedKey) throw new Error('Reply to the message you want to delete.');

    const key = {
      remoteJid: jid,
      fromMe: quotedParticipant === (ctx.sock.user?.id || '').split(':')[0] + '@s.whatsapp.net',
      id: quotedKey,
      participant: quotedParticipant,
    };
    await ctx.sock.sendMessage(jid, { delete: key });
  },
};
