import { store } from '../../core/store.js';

export default {
  name: 'mode',
  category: 'owner',
  description: 'Show or switch between self and public mode.',
  usage: '.mode public',
  ownerOnly: true,
  async execute(ctx) {
    const settings = store.settingsFor(ctx.sessionId);
    const requested = (ctx.args[0] || '').toLowerCase();

    if (!requested) {
      return ctx.reply(
        [
          `Mode: *${settings.mode}*`,
          '',
          'self   — only you (and owner numbers) may run commands',
          'public — anyone in a chat with the bot may use non-owner commands',
          '',
          `Change with ${settings.prefix}mode public`,
        ].join('\n'),
      );
    }

    if (!['self', 'public'].includes(requested)) {
      return ctx.reply('Mode must be "self" or "public".');
    }

    store.updateSession(ctx.sessionId, { mode: requested });
    await ctx.reply(`Mode set to *${requested}*.`);
  },
};
