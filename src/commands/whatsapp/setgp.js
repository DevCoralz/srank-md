import { downloadContentFromMessage } from 'baileys-theme';

import { guard } from '../../services/groups.js';

export default {
  name: 'setgp',
  category: 'admin',
  description: 'Set group profile picture (reply to image).',
  usage: '.setgp',
  groupOnly: true,
  async execute(ctx) {
    if (!(await guard(ctx))) return;
    const quoted = ctx.message?.message?.extendedTextMessage?.contextInfo?.quotedMessage;
    if (!quoted?.imageMessage) throw new Error('Reply to an image to set as group profile picture.');
    const stream = await downloadContentFromMessage(quoted.imageMessage, 'image');
    const chunks = [];
    for await (const c of stream) chunks.push(c);
    const buffer = Buffer.concat(chunks);
    await ctx.sock.updateProfilePicture(ctx.chatId, buffer);
    await ctx.reply('✅ Group profile picture updated.');
  },
};
