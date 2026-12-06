import { config } from '../../config/index.js';

export default {
  name: 'id',
  category: 'tools',
  description: 'Show chat, sender and session identifiers.',
  usage: '.id',
  async execute(ctx) {
    await ctx.reply(
      [
        `*${config.botName} · identifiers*`,
        '',
        `session : ${ctx.sessionId}`,
        `chat    : ${ctx.chatId}`,
        `sender  : ${ctx.userId}`,
        `type    : ${ctx.isGroup ? 'group' : ctx.isSelf ? 'self chat' : 'direct'}`,
        `owner   : ${ctx.isOwner ? 'yes' : 'no'}`,
      ].join('\n'),
    );
  },
};
