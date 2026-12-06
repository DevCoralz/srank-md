import { dispatcher } from '../../handlers/dispatcher.js';

export default {
  name: 'help',
  category: 'general',
  description: 'Usage for one command.',
  usage: '/help connect',
  async execute(ctx) {
    const name = (ctx.args[0] || '').toLowerCase();

    if (!name) {
      const names = dispatcher
        .all('telegram')
        .filter((cmd) => !cmd.ownerOnly || ctx.isOwner)
        .map((cmd) => `/${cmd.name}`);
      return ctx.reply(`Commands: ${names.join(', ')}\n\nDetails: /help <command>`);
    }

    const command = dispatcher.resolve('telegram', name);
    if (!command || (command.ownerOnly && !ctx.isOwner)) {
      return ctx.reply(`No command named "${name}".`);
    }

    await ctx.reply(
      [
        `/${command.name}`,
        command.description || '',
        '',
        `usage    : ${command.usage || `/${command.name}`}`,
        command.ownerOnly ? 'owner only' : null,
      ]
        .filter(Boolean)
        .join('\n'),
    );
  },
};
