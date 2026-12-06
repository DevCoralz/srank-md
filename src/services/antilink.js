import { store } from '../core/store.js';

const cache = new Map(); // chatId -> { meta, at }
const CACHE_MS = 60_000;
const LINK_PATTERN = /(chat\.whatsapp\.com\/|https?:\/\/|www\.)/i;

async function groupMeta(sock, chatId) {
  const hit = cache.get(chatId);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.meta;
  const meta = await sock.groupMetadata(chatId);
  cache.set(chatId, { meta, at: Date.now() });
  return meta;
}

export function invalidateGroupCache(chatId) {
  cache.delete(chatId);
}

export function participantOf(meta, userId) {
  const number = String(userId).split('@')[0].split(':')[0];
  return meta.participants.find((p) => p.id.split('@')[0].split(':')[0] === number) || null;
}

export function isAdmin(meta, userId) {
  const participant = participantOf(meta, userId);
  return participant?.admin === 'admin' || participant?.admin === 'superadmin';
}

/**
 * Deletes links from non-admin members when antilink is on.
 * Returns true when the message was handled.
 */
export async function enforceAntilink(ctx) {
  if (!ctx.isGroup) return false;
  if (!store.groupSettings(ctx.chatId).antilink) return false;
  if (ctx.isOwner) return false;
  if (!LINK_PATTERN.test(ctx.text)) return false;

  try {
    const meta = await groupMeta(ctx.sock, ctx.chatId);
    if (isAdmin(meta, ctx.userId)) return false;

    await ctx.sock.sendMessage(ctx.chatId, { delete: ctx.message.key });
    await ctx.reply(`🔗 Links are not allowed here, @${ctx.userId}.`);
    return true;
  } catch {
    return false;
  }
}
