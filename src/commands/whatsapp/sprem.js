import { downloadQuoted, downloadCurrent } from '../../services/media.js';
import { downloadContentFromMessage } from 'baileys-theme';
import { imageToWebp, videoToWebp } from '../../services/audioSticker.js';
import { sendPremiumSticker, sendAudioSticker } from '../../services/audioSticker.js';
import { extractSoundStickerInfo, getSoundStickerAudio, getSoundStickerAudioBySha } from '../../services/soundStickerWire.js';
import { extractWhatsAppExifMeta } from '../../services/stickerWebp.js';

export default {
  name: 'sprem',
  aliases: [],
  category: 'media',
  description: 'Convert a sticker, image or video to a premium sticker.',
  usage: '.sprem (reply to a sticker, image or video)',
  async execute(ctx) {
    let media = await downloadQuoted(ctx.message);
    if (!media) media = await downloadCurrent(ctx.message).catch(() => null);
    if (!media || (media.kind !== 'sticker' && media.kind !== 'image' && media.kind !== 'video')) {
      return ctx.reply('Reply to or send a sticker, image or video with .sprem');
    }

    try {
      let sticker;
      if (media.kind === 'sticker') sticker = media.buffer;
      else if (media.kind === 'image') sticker = await imageToWebp(media.buffer);
      else sticker = await videoToWebp(media.buffer);

      const content = ctx.message?.message || {};
      const contextInfo =
        content.extendedTextMessage?.contextInfo ||
        content.imageMessage?.contextInfo ||
        content.videoMessage?.contextInfo ||
        content.audioMessage?.contextInfo ||
        content.documentMessage?.contextInfo ||
        content.stickerMessage?.contextInfo ||
        null;
      const quoted = contextInfo?.quotedMessage || null;

      const soundInfo = quoted ? extractSoundStickerInfo(quoted) : null;
      const currentSoundInfo = extractSoundStickerInfo(ctx.message);

      let quotedAnimated = soundInfo?.isAnimated ?? (media.kind === 'sticker' ? false : false);
      let quotedAudio = null;
      if (currentSoundInfo?.audioMessage && (currentSoundInfo.audioMessage.url || currentSoundInfo.audioMessage.directPath)) {
        quotedAudio = currentSoundInfo.audioMessage;
        quotedAnimated = currentSoundInfo.isAnimated;
      } else if (soundInfo?.audioMessage && (soundInfo.audioMessage.url || soundInfo.audioMessage.directPath)) {
        quotedAudio = soundInfo.audioMessage;
      }
      if (!quotedAudio) {
        const cached = getSoundStickerAudio(contextInfo?.stanzaId);
        if (cached?.audioMessage) {
          quotedAudio = cached.audioMessage;
          quotedAnimated = cached.isAnimated;
        }
      }
      if (!quotedAudio && media.kind === 'sticker') {
        try {
          const meta = extractWhatsAppExifMeta(media.buffer);
          const sha = meta?.['sound-sha256'] || meta?.['soundSha256'];
          if (sha) {
            const cached = getSoundStickerAudioBySha(sha);
            if (cached?.audioMessage) {
              quotedAudio = cached.audioMessage;
              quotedAnimated = cached.isAnimated;
            }
          }
        } catch {}
      }

      if (quotedAudio && (quotedAudio.url || quotedAudio.directPath)) {
        const stream = await downloadContentFromMessage(quotedAudio, 'audio');
        const chunks = [];
        for await (const c of stream) chunks.push(c);
        const audioBuffer = Buffer.concat(chunks);
        if (!audioBuffer || !audioBuffer.length) throw new Error('Could not read sticker audio.');
        await sendAudioSticker(ctx.sock, ctx.chatId, sticker, Boolean(quotedAnimated), {
          buffer: audioBuffer,
          mimetype: quotedAudio.mimetype || 'audio/ogg; codecs=opus',
          seconds: quotedAudio.seconds || 5,
        }, { premium: true });
      } else {
        await sendPremiumSticker(ctx.sock, ctx.chatId, sticker);
      }
    } catch (error) {
      await ctx.reply(`Warning: ${error?.message || error}`);
    }
  },
};