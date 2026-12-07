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
  const chatId = message?.key?.remoteJid;
  if (!chatId || chatId === 'status@broadcast' || chatId.endsWith('@newsletter')) return;

  const text = extractText(message.message).trim();
  if (!text) return;

  store.bumpMessage();

  const ownNumber = botNumber(sock);
  const ownJid = ownNumber ? `${ownNumber}@s.whatsapp.net` : '';
  const isGroup = chatId.endsWith('@g.us');
  const isSelf = chatId === ownJid;
  const senderJid = message.key.fromMe ? ownJid : isGroup ? message.key.participant || chatId : chatId;
  const senderNumber = (senderJid || '').split('@')[0].split(':')[0];

  const settings = store.settingsFor(runtime.id);
  const isOwner =
    Boolean(message.key.fromMe) ||
    (ownNumber && senderNumber === ownNumber) ||
    config.whatsapp.owners.includes(senderNumber);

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
