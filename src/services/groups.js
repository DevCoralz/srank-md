/**
 * Shared helpers for group-admin commands.
 */

function bare(value) {
  return String(value || '').split('@')[0].split(':')[0].replace(/[^0-9]/g, '');
}

export function findBotParticipant(sock, participants) {
  if (!Array.isArray(participants) || participants.length === 0) return null;

  const sockUserId = sock?.user?.id || '';
  const botBareNumber = sockUserId.split('@')[0].split(':')[0];

  let botParticipant = participants.find((p) => {
    const pBare = p.id.split('@')[0].split(':')[0];
    return pBare === botBareNumber;
  });
  if (botParticipant) return botParticipant;

  try {
    const botLid = sock?.user?.lid;
    if (botLid) {
      const botLidBare = botLid.split('@')[0].split(':')[0];
      botParticipant = participants.find((p) => {
        if (!p.id.includes('@lid')) return false;
        return p.id.split('@')[0].split(':')[0] === botLidBare;
      });
      if (botParticipant) return botParticipant;
    }
  } catch (_) {}

  if (typeof sock?.getPNForLID === 'function') {
    botParticipant = participants.find((p) => {
      if (!p.id.includes('@lid')) return false;
      try {
        const resolved = sock.getPNForLID(p.id);
        return resolved && resolved.replace(/[^0-9]/g, '').includes(botBareNumber);
      } catch (_) {
        return false;
      }
    });
    if (botParticipant) return botParticipant;
  }

  if (typeof sock?.getLIDForPN === 'function') {
    try {
      const lid = sock.getLIDForPN(`${botBareNumber}@s.whatsapp.net`);
      const lidBare = String(lid || '').split('@')[0].split(':')[0];
      if (lidBare) {
        botParticipant = participants.find((p) => p.id.split('@')[0].split(':')[0] === lidBare);
        if (botParticipant) return botParticipant;
      }
    } catch (_) {}
  }

  const allLid = participants.every((p) => p.id.includes('@lid'));
  if (allLid) {
    const admins = participants.filter((p) => p.admin === 'admin' || p.admin === 'superadmin');
    if (admins.length === 1) return admins[0];
  }

  return null;
}

export function isBotGroupAdmin(sock, participants) {
  const botParticipant = findBotParticipant(sock, participants);
  return !!(botParticipant && (botParticipant.admin === 'admin' || botParticipant.admin === 'superadmin'));
}

function participantMatches(p, userId, sock) {
  const pBare = p.id.split('@')[0].split(':')[0];
  const uBare = bare(userId);
  if (pBare === uBare) return true;

  if (p.id.includes('@lid') && typeof sock?.getPNForLID === 'function') {
    try {
      const resolved = sock.getPNForLID(p.id);
      const resolvedBare = bare(resolved);
      if (resolvedBare && resolvedBare === uBare) return true;
    } catch (_) {}
  }

  if (typeof sock?.getLIDForPN === 'function') {
    try {
      const lid = sock.getLIDForPN(`${uBare}@s.whatsapp.net`);
      const lidBare = bare(lid);
      if (lidBare && lidBare === pBare) return true;
    } catch (_) {}
  }

  // If userId is a LID, resolve it to PN and compare.
  if (String(userId).includes('@lid') && typeof sock?.getPNForLID === 'function') {
    try {
      const resolved = sock.getPNForLID(String(userId));
      const resolvedBare = bare(resolved);
      if (resolvedBare && resolvedBare === pBare.replace(/[^0-9]/g, '')) return true;
    } catch (_) {}
  }

  return false;
}

export function isAdmin(meta, userId, sock) {
  if (!meta?.participants) return false;
  const participant = meta.participants.find((p) => participantMatches(p, userId, sock));
  return participant?.admin === 'admin' || participant?.admin === 'superadmin';
}

export async function groupContext(ctx) {
  const meta = await ctx.sock.groupMetadata(ctx.chatId);
  const botId = ctx.sock.user?.id || '';
  const senderIsAdmin = isAdmin(meta, ctx.userJid || ctx.userId, ctx.sock);
  const botIsAdmin = isBotGroupAdmin(ctx.sock, meta.participants);
  return { meta, senderIsAdmin, botIsAdmin };
}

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

export function normalizeJidToNumber(jid) {
  return String(jid || '').split('@')[0].split(':')[0];
}

export function lidToPhone(jid, sock) {
  const raw = String(jid || '');
  const bareId = raw.split('@')[0].split(':')[0];
  if (!raw.includes('@lid')) return bareId;
  if (sock && typeof sock.getPNForLID === 'function') {
    try {
      const pn = sock.getPNForLID(raw);
      if (pn) return String(pn).split('@')[0].split(':')[0];
    } catch (_) {}
  }
  return bareId;
}

export function displayTarget(jid, sock) {
  return `@${lidToPhone(jid, sock)}`;
}