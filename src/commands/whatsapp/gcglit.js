import { installChatThemeCodec } from '../../services/chatThemeWire.js';

const COLOR_MAP = {
  pink: '#FF69B4', blue: '#1E90FF', purple: '#8A2BE2', black: '#000000',
  green: '#22C55E', red: '#EF4444', yellow: '#EAB308', orange: '#F97316',
  white: '#FFFFFF', grey: '#808080', gray: '#808080', teal: '#14B8A6',
  navy: '#1E3A8A', cyan: '#06B6D4', lime: '#84CC16', magenta: '#D946EF',
  gold: '#F59E0B', silver: '#9CA3AF', brown: '#92400E', indigo: '#6366F1',
  violet: '#7C3AED', rose: '#F43F5E', slate: '#64748B',
};

function toArgb(hex) {
  let h = String(hex).replace(/^#/, '');
  if (h.length === 3) h = h.split('').map(c => c + c).join('');
  if (h.length === 6) h = 'FF' + h;
  return parseInt(h, 16) >>> 0;
}

async function sendTheme(ctx, setting) {
  await ctx.sock.relayMessage(
    ctx.chatId,
    { protocolMessage: { type: 34, chatThemeSetting: { settingTimestampMs: Date.now(), ...setting } } },
    { additionalAttributes: { type: 'media' } },
  );
}

function parseDuration(arg) {
  const s = String(arg || '').trim().toLowerCase();
  const m = s.match(/^(\d+(?:\.\d+)?)\s*(ms|s|m|min|sec|secs|mins)?$/);
  if (!m) return null;
  const n = parseFloat(m[1]);
  const unit = m[2] || 's';
  if (unit === 'ms') return Math.round(n);
  if (unit === 's' || unit === 'sec' || unit === 'secs') return Math.round(n * 1000);
  if (unit === 'm' || unit === 'min' || unit === 'mins') return Math.round(n * 60 * 1000);
  return null;
}

const active = new Map();

export default {
  name: 'gcglit',
  category: 'group',
  description: 'Rapidly cycle group chat theme colors for a duration.',
  usage: '.gcglit <duration> (e.g. 1m, 30s, 500ms) or .gcglit stop',
  groupOnly: true,
  async execute(ctx) {
    await installChatThemeCodec();
    if (!ctx.isGroup) return ctx.reply('Groups only.');

    const arg = (ctx.args || []).join(' ').trim();

    if (/^stop$/i.test(arg)) {
      const t = active.get(ctx.chatId);
      if (t) { t.stop = true; active.delete(ctx.chatId); }
      await ctx.reply('Stopped glitch.');
      return;
    }

    const dur = parseDuration(arg || '1m');
    if (!dur || dur < 100) {
      await ctx.reply('Usage: .gcglit 1m (or 30s, 500ms). Min 100ms.');
      return;
    }
    const capped = Math.min(dur, 2 * 60 * 1000);

    const prev = active.get(ctx.chatId);
    if (prev) prev.stop = true;

    const token = { stop: false };
    active.set(ctx.chatId, token);

    await ctx.reply(`Glitching theme for ${Math.round(capped / 1000)}s...`);

    const colors = Object.values(COLOR_MAP);
    let i = 0;
    const start = Date.now();
    while (Date.now() - start < capped && !token.stop) {
      const hex = colors[i % colors.length];
      const argb = toArgb(hex);
      try {
        await sendTheme(ctx, { solidColor: { backgroundLightArgb: argb, backgroundDarkArgb: argb, isDoodleEnabled: false } });
      } catch (e) {
      }
      i++;
      await new Promise(r => setTimeout(r, 0));
    }

    token.stop = true;
    active.delete(ctx.chatId);
    await ctx.reply('Glitch finished.');
  },
};