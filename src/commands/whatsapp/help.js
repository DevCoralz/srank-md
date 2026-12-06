import { dispatcher } from '../../handlers/dispatcher.js';

export default {
  name: 'help',
  category: 'general',
  description: 'Show details for one command.',
  usage: '.help ping',
  async execute(ctx) {
    const name = (ctx.args[0] || '').toLowerCase();

    if (!name) {
      return ctx.reply(
        [
          `*${ctx.settings.prefix}help <command>*`,
          '',
          `Example: ${ctx.settings.prefix}help prefix`,
          `Full list: ${ctx.settings.prefix}menu`,
        ].join('\n'),
      );
    }

    const command = dispatcher.resolve('whatsapp', name);
    if (!command || (command.ownerOnly && !ctx.isOwner)) {
      return ctx.reply(`No command named "${name}".`);
    }

    await ctx.reply(
      [
        `*${command.name}*`,
        command.description || '',
        '',
        `usage   : ${command.usage || `${ctx.settings.prefix}${command.name}`}`,
        `category: ${command.category}`,
        command.aliases.length ? `aliases : ${command.aliases.join(', ')}` : null,
        command.ownerOnly ? 'owner only' : null,
      ]
        .filter(Boolean)
        .join('\n'),
    );
  },
};
