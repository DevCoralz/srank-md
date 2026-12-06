import { sessionManager } from '../../core/sessionManager.js';
import { store } from '../../core/store.js';
import { normalizePhone } from '../../utils/phone.js';

export default {
  name: 'disconnect',
  category: 'session',
  description: 'Unlink a WhatsApp session and delete its credentials.',
  usage: '/disconnect 2348012345678',
  ownerOnly: true,
  async execute(ctx) {
    const phone = normalizePhone(ctx.args[0]);

    if (!phone) {
      const active = sessionManager.list();
      return ctx.reply(
        [
          'Usage: /disconnect <number>',
          '',
          active.length ? `Active: ${active.map((s) => `+${s.id}`).join(', ')}` : 'No active sessions.',
        ].join('\n'),
      );
    }

    if (!sessionManager.get(phone)) {
      return ctx.reply(`No active session for +${phone}.`);
    }

    await sessionManager.remove(phone, { removeFiles: true });
    store.forgetSession(phone);
    await ctx.reply(`🔌 Disconnected +${phone} and deleted its local credentials.`);
  },
};
