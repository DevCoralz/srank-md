import { config } from '../../config/index.js';
import { sessionManager } from '../../core/sessionManager.js';
import { store } from '../../core/store.js';
import { validatePhone } from '../../utils/phone.js';

async function waitForCode(runtime, timeoutMs = 25_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (runtime.pairingCode) return runtime.pairingCode;
    if (runtime.lastError) return null;
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  return null;
}

const pretty = (code) => String(code).match(/.{1,4}/g)?.join('-') ?? code;

export default {
  name: 'connect',
  category: 'session',
  description: 'Pair a WhatsApp number and receive an 8-digit code.',
  usage: '/connect 2348012345678',
  ownerOnly: true,
  async execute(ctx) {
    const input = ctx.args[0];

    if (!input) {
      return ctx.reply(
        [
          '📱 Pair a WhatsApp number',
          '',
          `Usage: /connect ${config.whatsapp.owners[0] || '2348012345678'}`,
          '',
          'Rules:',
          '• country code first, digits only',
          '• no +, no spaces, no leading 0',
          '',
          'You will get a code to enter in WhatsApp → Linked devices → Link with phone number.',
        ].join('\n'),
      );
    }

    const { valid, phone, reason } = validatePhone(input);
    if (!valid) return ctx.reply(`❌ ${reason}`);

    const existing = sessionManager.get(phone);
    if (existing?.connected) {
      return ctx.reply(`✅ +${phone} is already linked. Use /sessions to inspect it.`);
    }

    await ctx.reply(`⏳ Starting a session for +${phone}…`);

    const result = await sessionManager.create(phone, { fresh: Boolean(existing) });
    if (!result.ok) return ctx.reply(`❌ ${result.error}`);

    const code = await waitForCode(result.runtime);
    if (!code) {
      return ctx.reply(
        '⚠️ The socket started but no pairing code arrived. Check the console log, then run /disconnect ' +
          `${phone} and try again.`,
      );
    }

    store.updateSession(phone, { createdAt: new Date().toISOString() });

    await ctx.send(
      [
        `🔑 Pairing code for +${phone}`,
        '',
        `        ${pretty(code)}`,
        '',
        'On the phone:',
        '1. WhatsApp → Settings → Linked devices',
        '2. Link a device → Link with phone number',
        `3. Enter the code above`,
        '',
        'The code expires in a few minutes. This chat will not be notified when it succeeds — check /sessions.',
      ].join('\n'),
    );
  },
};
