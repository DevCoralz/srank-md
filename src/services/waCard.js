import { config } from '../config/index.js';
import { menuThumbnail } from './menuImage.js';
import { tinyCaps } from '../utils/tinycaps.js';

/** `December 7, 2026` — the date line Azula puts under the card title. */
export function cardDate() {
  return new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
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
