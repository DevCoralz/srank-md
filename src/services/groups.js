/**
 * Shared helpers for group-admin commands.
 */
export async function groupContext(ctx) {
  const meta = await ctx.sock.groupMetadata(ctx.chatId);
  const botId = ctx.sock.user?.id || '';
  const senderIsAdmin = isAdmin(meta, ctx.userId);
  const botIsAdmin = isAdmin(meta, botId);
  return { meta, senderIsAdmin, botIsAdmin };
}

export function isAdmin(meta, userId) {
  const number = String(userId).split('@')[0].split(':')[0];
  const participant = meta.participants.find(
    (p) => p.id.split('@')[0].split(':')[0] === number,
  );
  return participant?.admin === 'admin' || participant?.admin === 'superadmin';
}

/** Target from a mention or the quoted message. */
export function resolveTarget(ctx) {
  const info =
    ctx.message?.message?.extendedTextMessage?.contextInfo ||
    ctx.message?.message?.imageMessage?.contextInfo ||
    ctx.message?.message?.videoMessage?.contextInfo ||
    {};
  return info.mentionedJid?.[0] || info.participant || null;
}

export async function guard(ctx, { requireBotAdmin = true } = {}) {
  if (!ctx.isGroup) {
    await ctx.reply('👥 That command only works in a group.');
    return null;
  }

  const { meta, senderIsAdmin, botIsAdmin } = await groupContext(ctx);

  if (!senderIsAdmin && !ctx.isOwner) {
    await ctx.reply('🛡️ Only group admins can do that.');
    return null;
  }

  if (requireBotAdmin && !botIsAdmin) {
    await ctx.reply('🤖 I need to be a group admin to do that.');
    return null;
  }

  return meta;
}

export function displayTarget(jid) {
  return `@${String(jid).split('@')[0]}`;
}
