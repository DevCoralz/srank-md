const API_BASE = 'https://api.omegatech.app/api/tools/Smsverify';
const API_KEY = process.env.SMSVERIFY_API_KEY || '8f70528320967c790d1f1ebddabf181563c196d8';

async function call(action, params = {}) {
  const url = new URL(API_BASE);
  url.searchParams.set('action', action);
  url.searchParams.set('api_key', API_KEY);
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, value);
  }
  const response = await fetch(url);
  const text = await response.text();
  try {
    return JSON.parse(text);
  } catch {
    return { raw: text };
  }
}

export default {
  name: 'getsms',
  aliases: ['smscode', 'getcode'],
  category: 'tools',
  description: 'Fetch the SMS verification code for a number id.',
  usage: '.getsms <id>',
  async execute(ctx) {
    const id = ctx.args[0];
    if (!id) return ctx.reply(`Usage: ${ctx.settings.prefix}getsms <id>`);

    await ctx.reply('⏳ Checking for SMS…');
    const result = await call('status', { id });
    const data = result?.data;

    if (!result?.success) {
      return ctx.reply(`❌ ${result?.error || 'request failed'}`);
    }

    const raw = typeof data === 'string' ? data : data?.raw || JSON.stringify(data);
    const text = String(raw).trim();

    if (/^BAD_/i.test(text) || /^NO_BALANCE/i.test(text) || /^ERROR/i.test(text)) {
      if (/NO_BALANCE/i.test(text)) return ctx.reply('❌ no balance. fund your smsverify account.');
      return ctx.reply(`❌ ${text.toLowerCase()}`);
    }

    // SMS-Activate style: STATUS_OK:<code> or STATUS_WAIT_CODE
    if (text.startsWith('STATUS_OK:')) {
      const code = text.slice('STATUS_OK:'.length).trim();
      return ctx.reply(`✅ code: ${code}`);
    }
    if (text.startsWith('STATUS_WAIT_CODE')) {
      return ctx.reply('⏳ Still waiting for SMS…');
    }
    if (text.startsWith('STATUS_CANCEL')) {
      return ctx.reply('❌ Activation cancelled.');
    }

    return ctx.reply(`📱 ${text}`);
  },
};
