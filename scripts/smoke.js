#!/usr/bin/env node
/**
 * Offline smoke test: boots the store, loads every command and plugin, then
 * runs a few commands against a fake context. No network, no credentials.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const TMP_DATA = path.join(ROOT, 'data', '.smoke');

process.env.DATA_DIR = TMP_DATA;
process.env.BOT_NAME = 'SRank MD';
process.env.TELEGRAM_OWNER_IDS = '111';
process.env.WHATSAPP_OWNER_NUMBERS = '2348000000000';

await fs.rm(TMP_DATA, { recursive: true, force: true });

const { store } = await import('../src/core/store.js');
const { dispatcher } = await import('../src/handlers/dispatcher.js');
const { plugins } = await import('../src/core/plugins.js');

await store.init();
const registry = await dispatcher.load();
await plugins.load();

assert.equal(registry.whatsapp.length > 0, true, 'no WhatsApp commands loaded');
assert.equal(registry.telegram.length > 0, true, 'no Telegram commands loaded');

const replies = [];
const whatsappCtx = {
  platform: 'whatsapp',
  sessionId: '2348000000000',
  chatId: '2348000000000@s.whatsapp.net',
  userId: '2348000000000',
  senderName: 'Smoke',
  isGroup: false,
  isSelf: true,
  isOwner: true,
  prefix: '.',
  text: '.ping',
  command: 'ping',
  args: [],
  settings: { prefix: '.', mode: 'self' },
  runtime: { startedAt: Date.now() },
  reply: async (text) => replies.push(String(text)),
  send: async (text) => replies.push(String(text)),
};

const okResult = await dispatcher.execute('whatsapp', whatsappCtx);
assert.equal(okResult, 'ok', `ping returned ${okResult}`);
assert.equal(replies.length >= 1, true, 'ping produced no reply');
assert.match(replies.join('\n'), /Pong/i);

// Unknown command must not throw.
whatsappCtx.command = 'definitely-not-a-command';
assert.equal(await dispatcher.execute('whatsapp', whatsappCtx), 'not_found');

// Owner-only command is refused for a stranger.
whatsappCtx.command = 'stats';
whatsappCtx.isOwner = false;
replies.length = 0;
assert.equal(await dispatcher.execute('whatsapp', whatsappCtx), 'forbidden');

// Menu renders the Azula card and lists the categories.
whatsappCtx.command = 'menu';
whatsappCtx.args = [];
whatsappCtx.isOwner = true;
replies.length = 0;
assert.equal(await dispatcher.execute('whatsapp', whatsappCtx), 'ok');
assert.match(replies.join('\n'), /┌───⭓/);
assert.match(replies.join('\n'), /ᴅᴏᴡɴʟᴏᴀᴅꜱ/);
assert.doesNotMatch(replies.join('\n'), /open a category/);
assert.doesNotMatch(replies.join('\n'), /·\s*\.downloads/);
assert.ok(replies.join('\n').length < 1024, 'WhatsApp menu caption over 1024 characters');
const homeMenu = replies.join('\n');

// .menu ignores arguments: categories have their own commands now.
whatsappCtx.args = ['media'];
replies.length = 0;
assert.equal(await dispatcher.execute('whatsapp', whatsappCtx), 'ok');
assert.doesNotMatch(replies.join('\n'), /\.sticker/);
assert.equal(replies.join('\n'), homeMenu, 'the menu changed with the argument');

// Each category has its own command and lists only that category's commands.
for (const [name, present, absent] of [
  ['media', /\.sticker/, /\.ytmp3/],
  ['downloads', /\.ytmp3/, /\.sticker/],
  ['admin', /\.kick/, /\.sticker/],
]) {
  assert.ok(dispatcher.resolve('whatsapp', name), `.${name} is not registered`);
  whatsappCtx.command = name;
  whatsappCtx.args = [];
  replies.length = 0;
  assert.equal(await dispatcher.execute('whatsapp', whatsappCtx), 'ok', `.${name} failed`);
  assert.match(replies.join('\n'), present, `.${name} did not list its commands`);
  assert.doesNotMatch(replies.join('\n'), absent, `.${name} listed another category`);
}
whatsappCtx.command = 'menu';

// .owner shows the contact card (falls back to text without a socket).
whatsappCtx.command = 'owner';
whatsappCtx.args = [];
replies.length = 0;
assert.equal(await dispatcher.execute('whatsapp', whatsappCtx), 'ok');
assert.match(replies.join('\n'), /@devcoralz/);

// WhatsApp menu rides as an Azula ad-reply thumbnail, not a photo attachment.
const cards = [];
const cardCtx = {
  ...whatsappCtx,
  command: 'menu',
  args: [],
  message: { key: { id: 'smoke' } },
  sock: { sendMessage: async (chatId, payload) => cards.push(payload) },
};
assert.equal(await dispatcher.execute('whatsapp', cardCtx), 'ok');
const ad = cards.find((payload) => payload.contextInfo?.externalAdReply)?.contextInfo.externalAdReply;
assert.ok(ad, '.menu did not send an externalAdReply thumbnail card');
assert.equal(ad.mediaType, 1);
assert.equal(ad.renderLargerThumbnail, true);
assert.ok(Buffer.isBuffer(ad.thumbnail) && ad.thumbnail.length > 0, 'thumbnail buffer missing');
assert.deepEqual([...ad.thumbnail.subarray(0, 2)], [0xff, 0xd8], 'thumbnail is not a jpeg');
const cardContext = cards.find((payload) => payload.contextInfo?.externalAdReply)?.contextInfo;
assert.equal(cardContext?.forwardedNewsletterMessageInfo?.newsletterJid?.endsWith('@newsletter'), true, 'menu is not forwarded from the channel');
assert.equal(cardContext?.isForwarded, true, 'isForwarded missing');

// Telegram side: connect without arguments prints instructions.
const telegramReplies = [];
const telegramCtx = {
  platform: 'telegram',
  sessionId: null,
  chatId: 111,
  userId: 111,
  senderName: 'Smoke',
  isGroup: false,
  isSelf: true,
  isOwner: true,
  prefix: '/',
  text: '/connect',
  command: 'connect',
  args: [],
  settings: { prefix: '/', mode: 'self' },
  reply: async (text) => telegramReplies.push(String(text)),
  send: async (text) => telegramReplies.push(String(text)),
};
assert.equal(await dispatcher.execute('telegram', telegramCtx), 'ok');
assert.match(telegramReplies.join('\n'), /Pair a WhatsApp number/);

// Telegram HTML must only contain tags Telegram understands, or the API 400s.
const ALLOWED_TAGS = new Set([
  'b', 'strong', 'i', 'em', 'u', 'ins', 's', 'strike', 'del', 'a', 'code', 'pre', 'blockquote', 'tg-spoiler', 'span', 'tg-emoji',
]);
const assertTelegramHtml = (label, html) => {
  for (const [, tag] of String(html).matchAll(/<\/?([a-zA-Z-]+)/g)) {
    assert.ok(ALLOWED_TAGS.has(tag.toLowerCase()), `${label}: unsupported HTML tag <${tag}>`);
  }
};

const htmlReplies = [];
const htmlCtx = {
  ...telegramCtx,
  args: [],
  reply: async (text, options = {}) => htmlReplies.push({ text: String(text), options }),
  send: async (text, options = {}) => htmlReplies.push({ text: String(text), options }),
};
for (const [command, args] of [['start', []], ['menu', []], ['categories', []], ['tools', []], ['help', ['connect']], ['owner', []]]) {
  htmlCtx.command = command;
  htmlCtx.args = args;
  assert.equal(await dispatcher.execute('telegram', htmlCtx), 'ok', `${command} failed`);
}
assert.equal(htmlReplies.length >= 5, true, 'expected HTML replies from start/menu/owner/help');
for (const [index, reply] of htmlReplies.entries()) {
  if (reply.options?.parse_mode === 'HTML') {
    assertTelegramHtml(`reply ${index}`, reply.text);
    assert.ok(reply.text.length < 1024, `reply ${index} is too long for a photo caption`);
  }
}

// Telegram ownership: a stranger is refused, the configured owner is served.
const { handleTelegramMessage } = await import('../src/handlers/telegramHandler.js');
const sent = [];
const fakeBot = {
  sendMessage: async (chatId, text) => sent.push({ chatId, text }),
  answerCallbackQuery: async () => {},
};
const fakeMessage = (id, text) => ({
  from: { id, first_name: 'Smoke' },
  chat: { id, type: 'private' },
  message_id: 1,
  text,
});

await handleTelegramMessage(fakeBot, fakeMessage(222, '/stats'));
assert.equal(sent.length, 1, 'stranger should get exactly one notice');
assert.match(sent[0].text, /private bot/i);

sent.length = 0;
await handleTelegramMessage(fakeBot, fakeMessage(111, '/ping'));
assert.ok(sent.some((m) => /online/i.test(m.text)), 'owner command did not run');

console.log(
  [
    `✓ ${registry.whatsapp.length} WhatsApp command(s), ${registry.telegram.length} Telegram command(s)`,
    `✓ plugins loaded: ${plugins.plugins.length}`,
    '✓ ping, unknown-command, owner gate, menu and /connect behave',
    '✓ start/menu/help HTML uses only tags Telegram accepts',
    '✓ strangers are refused, the configured owner is served',
  ].join('\n'),
);

await store.close();
await fs.rm(TMP_DATA, { recursive: true, force: true });
