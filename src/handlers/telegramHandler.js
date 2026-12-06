import { timingSafeEqual } from 'node:crypto';
import { config } from '../config/index.js';
import { store } from '../core/store.js';
import { logger } from '../core/logger.js';
import { dispatcher } from './dispatcher.js';

const strangers = new Map(); // chatId -> last notice timestamp
const STRANGER_NOTICE_MS = 15_000;

function displayName(from) {
  return [from.first_name, from.last_name].filter(Boolean).join(' ') || from.username || String(from.id);
}

function configuredOwnerId() {
  return config.telegram.owners[0] || store.data.telegramOwnerId || null;
}

export function isTelegramOwner(userId) {
  const ownerId = configuredOwnerId();
  return ownerId !== null && String(ownerId) === String(userId);
}

function codeMatches(given) {
  const expected = config.telegram.claimCode;
  if (!expected) return false;
  const a = Buffer.from(String(given));
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

async function tellStranger(bot, chatId) {
  const last = strangers.get(chatId) || 0;
  if (Date.now() - last < STRANGER_NOTICE_MS) return;
  strangers.set(chatId, Date.now());
  await bot.sendMessage(chatId, 'This is a private bot.').catch(() => {});
}

/**
 * Handles the claim flow before an owner exists. Returns true when the message
 * was consumed and must not fall through to commands.
 */
async function handleUnclaimed(bot, msg, command, args) {
  const ownerId = configuredOwnerId();
  if (ownerId !== null) return false;

  if (command === 'start' && config.telegram.claimCode && codeMatches(args[0])) {
    store.setTelegramOwnerId(msg.from.id);
    await bot.sendMessage(msg.chat.id, '✅ Claimed. This chat now controls the bot.');
    return true;
  }

  await tellStranger(bot, msg.chat.id);
  if (command === 'start') {
    const hint = config.telegram.claimCode
      ? 'This bot is not claimed yet. Send /start <owner code> using TELEGRAM_CLAIM_CODE from .env.'
      : 'No owner is configured. Set TELEGRAM_OWNER_IDS or TELEGRAM_CLAIM_CODE in .env, then restart.';
    await bot.sendMessage(msg.chat.id, hint).catch(() => {});
  }
  return true;
}

export function buildTelegramContext(bot, msg, textOverride = null) {
  const from = msg.from || { id: msg.chat.id, first_name: 'User' };
  const text = textOverride ?? msg.text ?? '';
  const [head, ...args] = text.trim().split(/\s+/);

  return {
    platform: 'telegram',
    sessionId: null,
    chatId: msg.chat.id,
    userId: from.id,
    senderName: displayName(from),
    isGroup: msg.chat.type !== 'private',
    isSelf: msg.chat.type === 'private' && from.id === msg.chat.id,
    isOwner: isTelegramOwner(from.id),
    prefix: '/',
    text,
    command: head.replace(/^\//, '').split('@')[0].toLowerCase(),
    args,
    raw: msg,
    bot,
    settings: { prefix: '/', mode: 'self' },
    reply: (content, options = {}) =>
      bot.sendMessage(msg.chat.id, String(content), { reply_to_message_id: msg.message_id, ...options }),
    send: (content, options = {}) => bot.sendMessage(msg.chat.id, String(content), options),
  };
}

export async function handleTelegramMessage(bot, msg) {
  if (!msg.from || !msg.text || !msg.text.startsWith('/')) return;

  const [head, ...args] = msg.text.trim().split(/\s+/);
  const command = head.replace(/^\//, '').split('@')[0].toLowerCase();

  if (await handleUnclaimed(bot, msg, command, args)) return;

  if (!isTelegramOwner(msg.from.id)) {
    logger.warn(`Refused control command from ${msg.from.id}.`, 'TELEGRAM');
    await tellStranger(bot, msg.chat.id);
    return;
  }

  const ctx = buildTelegramContext(bot, msg);
  const result = await dispatcher.execute('telegram', ctx);
  if (result === 'not_found') await ctx.reply('Unknown command. Try /help or /menu.');
}

export async function handleTelegramCallback(bot, query) {
  const msg = query.message;
  await bot.answerCallbackQuery(query.id).catch(() => {});
  if (!msg || !isTelegramOwner(query.from?.id)) return;

  const data = String(query.data || '');
  if (!data.startsWith('/')) {
    logger.warn(`Unhandled callback data: ${data}`, 'TELEGRAM');
    return;
  }

  const ctx = buildTelegramContext(bot, { ...msg, from: query.from, text: data });
  await dispatcher.execute('telegram', ctx);
}
