import { store } from '../../core/store.js';

export default {
  name: 'prefix',
  category: 'owner',
  description: 'Show or change this session’s command prefix.',
  usage: '.prefix !',
  ownerOnly: true,
  async execute(ctx) {
    const settings = store.settingsFor(ctx.sessionId);
    const next = ctx.args[0];

    if (!next) {
      return ctx.reply(`Current prefix: "${settings.prefix}". Change it with ${settings.prefix}prefix !`);
    }

    if (next.length > 3 || /\s/.test(next)) {
      return ctx.reply('A prefix must be 1–3 characters with no spaces.');
    }

    store.updateSession(ctx.sessionId, { prefix: next });
    await ctx.reply(`Prefix set to "${next}". Try ${next}menu.`);
  },
};
