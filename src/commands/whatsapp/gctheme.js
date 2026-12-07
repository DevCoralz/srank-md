import fs from 'node:fs';
import crypto from 'node:crypto';
import os from 'node:os';
import path from 'node:path';
import { downloadQuoted, downloadCurrent } from '../../services/media.js';
import { MEDIA_PATH_MAP } from 'baileys-theme';
import { installChatThemeCodec } from '../../services/chatThemeWire.js';

const COLOR_MAP = {
  pink: '#FF69B4', blue: '#1E90FF', purple: '#8A2BE2', black: '#000000',
  green: '#22C55E', red: '#EF4444', yellow: '#EAB308', orange: '#F97316',
  white: '#FFFFFF', grey: '#808080', gray: '#808080', teal: '#14B8A6',
  navy: '#1E3A8A', cyan: '#06B6D4', lime: '#84CC16', magenta: '#D946EF',
  gold: '#F59E0B', silver: '#9CA3AF', brown: '#92400E', indigo: '#6366F1',
  violet: '#7C3AED', rose: '#F43F5E', slate: '#64748B',
};

const THEMES = [
  'Default-Blue@Minimal', 'Default-Blue@Tonal@Minimal', 'Emerald@Minimal',
  'Emerald@Tonal@Minimal', 'Pink@Minimal', 'Red@Minimal', 'Royal-Blue@Minimal',
  'Tyrian-Purple@Minimal', 'WhatsApp-Green@Minimal',
];

function parseColor(input) {
  const s = String(input || '').trim();
  if (COLOR_MAP[s.toLowerCase()]) return COLOR_MAP[s.toLowerCase()];
  if (/^#?[0-9a-fA-F]{3,8}$/.test(s)) {
    let h = s.replace(/^#/, '');
    if (h.length === 3) h = h.split('').map(c => c + c).join('');
    if (h.length === 6) return '#' + h;
    if (h.length === 8) return '#' + h.slice(2);
  }
  return null;
}

function toArgb(hex) {
  let h = String(hex).replace(/^#/, '');
  if (h.length === 3) h = h.split('').map(c => c + c).join('');
  if (h.length === 6) h = 'FF' + h;
  return parseInt(h, 16) >>> 0;
}

async function uploadImage(sock, buffer) {
  const mediaKey = crypto.randomBytes(32);
  const expanded = crypto.hkdfSync('sha256', mediaKey, Buffer.alloc(0), Buffer.from('Chat Wallpaper'), 112);
  const cipherKey = Buffer.from(expanded.slice(16, 48));
  const iv = Buffer.from(expanded.slice(0, 16));
  const macKey = Buffer.from(expanded.slice(48, 80));

  const aes = crypto.createCipheriv('aes-256-cbc', cipherKey, iv);
  const hmac = crypto.createHmac('sha256', macKey);
  hmac.update(iv);
  const sha256Plain = crypto.createHash('sha256');
  const sha256Enc = crypto.createHash('sha256');

  const tmpDir = os.tmpdir();
  const id = crypto.randomBytes(8).toString('hex');
  const encFilePath = path.join(tmpDir, `chat-wallpaper-${id}-enc`);
  const out = fs.createWriteStream(encFilePath);

  const encrypted = Buffer.concat([aes.update(buffer), aes.final()]);
  sha256Plain.update(buffer);
  sha256Enc.update(encrypted);
  hmac.update(encrypted);
  const mac = hmac.digest().slice(0, 10);
  sha256Enc.update(mac);
  const fileSha256 = sha256Plain.digest();
  const fileEncSha256 = sha256Enc.digest();

  await new Promise((resolve, reject) => {
    out.write(encrypted, (err) => {
      if (err) return reject(err);
      out.write(mac, (err2) => {
        if (err2) return reject(err2);
        out.end(resolve);
      });
    });
  });

  MEDIA_PATH_MAP['chat-wallpaper'] = '/mms/chat-wallpaper-image';
  let directPath;
  try {
    const res = await sock.waUploadToServer(encFilePath, {
      fileEncSha256B64: fileEncSha256.toString('base64'),
      mediaType: 'chat-wallpaper',
      timeoutMs: 60000,
    });
    directPath = res?.directPath;
    if (!directPath) throw new Error('upload returned no direct path');
  } finally {
    try { fs.unlinkSync(encFilePath); } catch {}
  }

  return {
    directPath,
    mediaKey,
    fileEncSha256,
    fileSha256,
    dimLevel: 0,
  };
}

async function sendTheme(ctx, setting) {
  await ctx.sock.relayMessage(
    ctx.chatId,
    { protocolMessage: { type: 34, chatThemeSetting: { settingTimestampMs: Date.now(), ...setting } } },
    { additionalAttributes: { type: 'media' } },
  );
}

export default {
  name: 'gctheme',
  category: 'group',
  description: 'Change the group chat theme/wallpaper for all members (admin only).',
  usage: '.gctheme <color|theme|reset|url> (or reply to an image)',
  groupOnly: true,
  async execute(ctx) {
    await installChatThemeCodec();
    if (!ctx.isGroup) return ctx.reply('Groups only.');

    const arg = (ctx.args || []).join(' ').trim();

    if (!arg) {
      const media = await downloadQuoted(ctx.message).catch(() => null) || await downloadCurrent(ctx.message).catch(() => null);
      if (media && (media.kind === 'image' || media.kind === 'sticker')) {
        try {
          const uploaded = await uploadImage(ctx.sock, media.buffer);
          await sendTheme(ctx, { customImage: uploaded });
          await ctx.reply('Group wallpaper updated for all members.');
        } catch (e) {
          await ctx.reply(`Warning: ${e?.message || e}`);
        }
        return;
      }
      return ctx.reply('Group Chat Theme options. Use .gctheme opt');
    }

    if (/^(opt|options|list)$/i.test(arg)) {
      return ctx.reply('Group Chat Theme options. Use .gctheme opt');
    }

    try {
      if (/^reset$/i.test(arg)) {
        await sendTheme(ctx, { clearTheme: true, colorSchemeId: 'Default-Blue@Minimal' });
        await ctx.reply('Group theme reset to default.');
        return;
      }

      if (/^https?:\/\//i.test(arg)) {
        const res = await fetch(arg);
        if (!res.ok) throw new Error(`Could not download image: HTTP ${res.status}`);
        const buf = Buffer.from(await res.arrayBuffer());
        const uploaded = await uploadImage(ctx.sock, buf);
        await sendTheme(ctx, { customImage: uploaded });
        await ctx.reply('Group wallpaper updated for all members.');
        return;
      }

      const hex = parseColor(arg);
      if (hex) {
        const argb = toArgb(hex);
        await sendTheme(ctx, { solidColor: { backgroundLightArgb: argb, backgroundDarkArgb: argb, isDoodleEnabled: false } });
        await ctx.reply(`group theme set to ${arg.toLowerCase()}`);
        return;
      }

      const theme = THEMES.find(t => t.toLowerCase() === arg.toLowerCase());
      if (theme) {
        await sendTheme(ctx, { colorSchemeId: theme });
        await ctx.reply('Group theme updated for all members.');
        return;
      }

      const media = await downloadQuoted(ctx.message).catch(() => null) || await downloadCurrent(ctx.message).catch(() => null);
      if (media && (media.kind === 'image' || media.kind === 'sticker')) {
        try {
          const uploaded = await uploadImage(ctx.sock, media.buffer);
          await sendTheme(ctx, { customImage: uploaded });
          await ctx.reply('Group wallpaper updated for all members.');
        } catch (e) {
          await ctx.reply(`Warning: ${e?.message || e}`);
        }
        return;
      }

      await ctx.reply('Unknown theme. Use .gctheme opt to list options.');
    } catch (error) {
      await ctx.reply(`Warning: ${error?.message || error}`);
    }
  },
};