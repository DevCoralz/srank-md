import { config } from '../config/index.js';
import { store } from '../core/store.js';
import { logger } from '../core/logger.js';
import { plugins } from '../core/plugins.js';
import { enforceAntilink } from '../services/antilink.js';
import { dispatcher } from './dispatcher.js';

function extractText(message) {
  if (!message) return '';
  if (message.conversation) return message.conversation;
  if (message.extendedTextMessage?.text) return message.extendedTextMessage.text;
  if (message.imageMessage?.caption) return message.imageMessage.caption;
  if (message.videoMessage?.caption) return message.videoMessage.caption;
  if (message.documentMessage?.caption) return message.documentMessage.caption;
  // Tapped reply buttons and list rows arrive with the picked id, not text.
  if (message.buttonsResponseMessage?.selectedButtonId) return message.buttonsResponseMessage.selectedButtonId;
  if (message.templateButtonReplyMessage?.selectedId) return message.templateButtonReplyMessage.selectedId;
  if (message.listResponseMessage?.singleSelectReply?.selectedRowId) {
    return message.listResponseMessage.singleSelectReply.selectedRowId;
  }
  return '';
}

function botNumber(sock) {
  return (sock?.user?.id || '').split(':')[0].split('@')[0];
}

export async function handleWhatsAppMessage(runtime, message) {
  const { sock } = runtime;
  const rawChatId = message?.key?.remoteJid;
  const altChatId = message?.key?.remoteJidAlt;
  // Prefer the @g.us JID when a group is addressed via a LID.
  const chatId =
    altChatId && altChatId.endsWith('@g.us') && !(rawChatId && rawChatId.endsWith('@g.us'))
      ? altChatId
      : rawChatId;
  if (!chatId || chatId === 'status@broadcast' || chatId.endsWith('@newsletter')) return;

  // Cache sound-sticker audio bytes for later reuse (e.g. .sprem preserving sound).
  try {
    const asm = message?.message?.audioStickerMessage?.message?.stickerMessage;
    const audio = asm?.audioMessage;
    if (audio && (audio.url || audio.directPath) && message?.key?.id) {
      const { cacheSoundStickerAudio } = await import('../services/soundStickerWire.js');
      cacheSoundStickerAudio(message.key.id, audio, asm.isAnimated);
    }
  } catch {}

  // Log incoming chat-theme protocol messages for reverse-engineering exact fields.
  try {
    const findProto = (obj, depth = 0) => {
      if (!obj || typeof obj !== 'object' || depth > 4) return null;
      if (obj.protocolMessage?.chatThemeSetting || obj.protocolMessage?.type === 34) return obj.protocolMessage;
      for (const k of Object.keys(obj)) {
        const r = findProto(obj[k], depth + 1);
        if (r) return r;
      }
      return null;
    };
    // Broad protocol-message logging to capture any theme-related stanza.
  try {
    const topPm = message?.message?.protocolMessage;
    if (topPm) {
      logger.info(`PROTO IN: type=${topPm.type} keys=${Object.keys(topPm).join(',')}`, runtime.id);
    }
  } catch {}
  const pm = findProto(message?.message);
    if (pm) {
      const replacer = (k, v) => {
        if (typeof v === 'bigint') return v.toString();
        if (Buffer.isBuffer(v) || v instanceof Uint8Array) return `<bytes ${v.length}>`;
        return v;
      };
      logger.info(`INCOMING THEME: ${JSON.stringify(pm, replacer)}`, runtime.id);
      logger.info(`INCOMING THEME CHAT: ${chatId} raw=${rawChatId} alt=${altChatId}`, runtime.id);
      logger.info(`INCOMING THEME FULLMSG: ${JSON.stringify(message?.message, replacer)}`, runtime.id);
    }
  } catch (e) {
    logger.error('Theme log failed', e, runtime.id);
  }

  const text = extractText(message.message).trim();
  if (!text) return;

  store.bumpMessage();

  const ownNumber = botNumber(sock);
  const ownJid = ownNumber ? `${ownNumber}@s.whatsapp.net` : '';
  const isGroup =
    (chatId && chatId.endsWith('@g.us')) ||
    (rawChatId && rawChatId.endsWith('@g.us')) ||
    (altChatId && altChatId.endsWith('@g.us'));
  const isSelf = chatId === ownJid;
  const senderJid = message.key.fromMe ? ownJid : isGroup ? message.key.participant || chatId : chatId;
  const senderNumber = (senderJid || '').split('@')[0].split(':')[0];

  const settings = store.settingsFor(runtime.id);
  const sudoList = Array.isArray(settings.sudo) ? settings.sudo : [];
  const isSudo = sudoList.includes(senderNumber);
  const isOwner =
    Boolean(message.key.fromMe) ||
    (ownNumber && senderNumber === ownNumber) ||
    config.whatsapp.owners.includes(senderNumber) ||
    isSudo;

  const prefix = settings.prefix;
  const hasPrefix = text.startsWith(prefix);

  const ctx = {
    platform: 'whatsapp',
    sessionId: runtime.id,
    chatId,
    userId: senderNumber || chatId,
    senderName: message.pushName || senderNumber || 'User',
    isGroup,
    isSelf,
    isOwner,
    userJid: senderJid,
    prefix,
    text,
    raw: message,
    message,
    sock,
    runtime,
    settings,
    reply: (content, options = {}) => sock.sendMessage(chatId, { text: String(content) }, { quoted: message, ...options }),
    send: (content, options = {}) => sock.sendMessage(chatId, { text: String(content) }, options),
  };

  await plugins.run(ctx);

  // Intercept replies that complete a pending two-step .saudio flow (no prefix needed).
  try {
    const { handlePendingSaudio } = await import('../services/audioSticker.js');
    if (await handlePendingSaudio(runtime, message, ctx)) return;
  } catch (error) {
    logger.error('Pending saudio handling failed', error, runtime.id);
  }

  // Antilink moderation runs before command dispatch.
  if (isGroup && (await enforceAntilink(ctx))) return;

  if (!hasPrefix) return;

  if (settings.mode === 'self' && !isOwner) {
    return; // silent in self mode for strangers
  }

  const [command, ...args] = text.slice(prefix.length).trim().split(/\s+/);
  if (!command) return;

  ctx.command = command.toLowerCase();
  ctx.args = args;

  const result = await dispatcher.execute('whatsapp', ctx);
  if (result === 'not_found') {
    // Unknown commands stay quiet in groups; owners get a hint in direct chats.
    if (!isGroup && isOwner) {
      await ctx.reply(`Unknown command "${prefix}${command}". Try ${prefix}menu.`);
    }
    logger.info(`Unknown command from ${senderNumber}: ${command}`, runtime.id);
  }
}
