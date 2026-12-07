import { proto, generateWAMessageFromContent } from '@whiskeysockets/baileys';
import { config } from '../config/index.js';
import { menuThumbnail } from './menuImage.js';
import { tinyCaps } from '../utils/tinycaps.js';

/** `December 7, 2026` — the date line Azula puts under the card title. */
export function cardDate() {
  return new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}

/** Azula's channel header: the card looks forwarded from the bot's channel. */
function forwardedFromChannel() {
  return {
    forwardingScore: 0,
    isForwarded: true,
    forwardedNewsletterMessageInfo: {
      newsletterJid: config.newsletterJid,
      newsletterName: config.botName,
      serverMessageId: 1,
    },
  };
}

/**
 * Azula's WhatsApp menu card: plain text plus a `contextInfo.externalAdReply`
 * thumbnail. Baileys only renders the picture as a preview thumbnail (not a
 * photo attachment) when `thumbnail` is a real jpeg Buffer and mediaType is 1.
 */
export async function sendThumbnailCard(ctx, text, { title, body } = {}) {
  if (!ctx.sock?.sendMessage) return false;

  const thumbnail = await menuThumbnail();
  if (!thumbnail) return false;

  try {
    await ctx.sock.sendMessage(
      ctx.chatId,
      {
        text: String(text),
        contextInfo: {
          ...forwardedFromChannel(),
          externalAdReply: {
            title: title || tinyCaps(config.botName),
            body: body || tinyCaps(`${cardDate()}`),
            mediaType: 1,
            thumbnail,
            thumbnailUrl: '',
            sourceUrl: '',
            showAdAttribution: false,
            renderLargerThumbnail: true,
          },
        },
      },
      { quoted: ctx.message },
    );
    return true;
  } catch {
    return false;
  }
}

/** Azula relays quick-reply buttons with the same native-flow biz node. */
async function relayWithBiz(sock, jid, message) {
  const biz = {
    tag: 'biz',
    attrs: {},
    content: [
      {
        tag: 'interactive',
        attrs: { type: 'native_flow', v: '1' },
        content: [{ tag: 'native_flow', attrs: { v: '9', name: 'mixed' } }],
      },
    ],
  };
  if (!jid.endsWith('@g.us')) biz.content.push({ tag: 'bot', attrs: { biz_bot: '1' } });

  await sock.relayMessage(jid, message.message, {
    messageId: message.key.id,
    additionalNodes: [biz],
  });
}

/**
 * Same thumbnail card as `sendThumbnailCard`, but with tappable reply buttons
 * built exactly like Azula's `.topup` Confirm/Cancel message (`buttonsMessage`).
 * Tapping a button sends its id as a normal message, so ids are commands.
 */
export async function sendButtonCard(ctx, text, buttons, { title, body, footer } = {}) {
  if (!ctx.sock?.relayMessage || !ctx.chatId) return false;

  const thumbnail = await menuThumbnail();
  if (!thumbnail) return false;

  const list = (buttons || []).slice(0, 3);
  if (!list.length) return false;

  try {
    const payload = proto.Message.fromObject({
      buttonsMessage: {
        contextInfo: {
          ...forwardedFromChannel(),
          externalAdReply: {
            title: title || tinyCaps(config.botName),
            body: body || tinyCaps(cardDate()),
            mediaType: 1,
            thumbnail,
            thumbnailUrl: '',
            sourceUrl: '',
            showAdAttribution: false,
            renderLargerThumbnail: true,
          },
        },
        contentText: String(text),
        footerText: footer || tinyCaps(config.botName),
        buttons: list.map((button) => ({
          buttonId: String(button.id),
          buttonText: { displayText: String(button.text) },
          type: 1,
        })),
        headerType: 1,
      },
    });

    const message = generateWAMessageFromContent(ctx.chatId, payload, { userJid: ctx.sock.user.id });
    await relayWithBiz(ctx.sock, ctx.chatId, message);
    return true;
  } catch {
    return false;
  }
}
