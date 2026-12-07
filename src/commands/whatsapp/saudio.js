import { downloadQuoted, downloadCurrent, firstUrl } from '../../services/media.js';
import {
  imageToWebp,
  videoToWebp,
  buildVoiceNote,
  sendAudioSticker,
  setPendingSaudio,
} from '../../services/audioSticker.js';
import { downloadMedia } from '../../services/ytdlp.js';

const SOCIAL_RE = /tiktok\.com|instagram\.com|instagr\.am|facebook\.com|fb\.watch|fb\.com/i;

function isSocialUrl(url) {
  return SOCIAL_RE.test(String(url || ''));
}

async function fetchAudioBuffer(url) {
  if (isSocialUrl(url)) {
    const { buffer } = await downloadMedia(url);
    return { buffer, ext: 'mp4', isVideo: true };
  }
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Could not download audio: HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  const ext = guessExt(url, res.headers.get('content-type'));
  return { buffer: buf, ext, isVideo: false };
}

function guessExt(url, contentType) {
  const m = String(url || '').match(/\.([a-z0-9]{2,4})(?:[?#]|$)/i);
  if (m) {
    const e = m[1].toLowerCase();
    if (['mp3', 'ogg', 'opus', 'wav', 'm4a', 'aac', 'flac', 'mp4', 'webm'].includes(e)) return e === 'opus' ? 'ogg' : e;
  }
  const ct = String(contentType || '').toLowerCase();
  if (ct.includes('ogg')) return 'ogg';
  if (ct.includes('mpeg') || ct.includes('mp3')) return 'mp3';
  if (ct.includes('mp4') || ct.includes('video')) return 'mp4';
  if (ct.includes('wav')) return 'wav';
  return 'mp3';
}

async function toStickerVisual(media) {
  if (!media) return null;
  if (media.kind === 'sticker') return { buffer: media.buffer, animated: Boolean(media.node?.isAnimated) };
  if (media.kind === 'image') return { buffer: await imageToWebp(media.buffer), animated: false };
  if (media.kind === 'video') return { buffer: await videoToWebp(media.buffer), animated: true };
  return null;
}

export default {
  name: 'saudio',
  category: 'media',
  description: 'Sticker with sound.',
  usage: '.saudio (reply to a sticker with an audio/video)',
  async execute(ctx) {
    const quoted = await downloadQuoted(ctx.message);
    const current = await downloadCurrent(ctx.message);
    const link = firstUrl(ctx.args.join(' '));

    if (link && isSocialUrl(link) && !quoted && !current) {
      try {
        const { buffer } = await downloadMedia(link);
        const sticker = await videoToWebp(buffer);
        const audio = await buildVoiceNote(ctx.sock, buffer, 'mp4', 15);
        await sendAudioSticker(ctx.sock, ctx.chatId, sticker, true, audio);
      } catch (error) {
        await ctx.reply(`Warning: ${error?.message || error}`);
      }
      return;
    }

    if (quoted && quoted.kind === 'video' && !current && !link) {
      try {
        const sticker = await videoToWebp(quoted.buffer);
        const audio = await buildVoiceNote(ctx.sock, quoted.buffer, 'mp4', 15);
        await sendAudioSticker(ctx.sock, ctx.chatId, sticker, true, audio);
      } catch (error) {
        await ctx.reply(`Warning: ${error?.message || error}`);
      }
      return;
    }

    if (current && current.kind === 'video' && !quoted && !link) {
      try {
        const sticker = await videoToWebp(current.buffer);
        const audio = await buildVoiceNote(ctx.sock, current.buffer, 'mp4', 15);
        await sendAudioSticker(ctx.sock, ctx.chatId, sticker, true, audio);
      } catch (error) {
        await ctx.reply(`Warning: ${error?.message || error}`);
      }
      return;
    }

    if ((current && (current.kind === 'image' || current.kind === 'video')) && quoted && quoted.kind === 'audio') {
      try {
        const visual = await toStickerVisual(current);
        const audio = await buildVoiceNote(ctx.sock, quoted.buffer, 'ogg', 15);
        await sendAudioSticker(ctx.sock, ctx.chatId, visual.buffer, visual.animated, audio);
      } catch (error) {
        await ctx.reply(`Warning: ${error?.message || error}`);
      }
      return;
    }

    if (quoted && (quoted.kind === 'sticker' || quoted.kind === 'image') && current && (current.kind === 'audio' || current.kind === 'video')) {
      try {
        const visual = await toStickerVisual(quoted);
        const audio = await buildVoiceNote(
          ctx.sock,
          current.buffer,
          current.kind === 'video' ? 'mp4' : 'ogg',
          15,
        );
        await sendAudioSticker(ctx.sock, ctx.chatId, visual.buffer, visual.animated, audio);
      } catch (error) {
        await ctx.reply(`Warning: ${error?.message || error}`);
      }
      return;
    }

    if (quoted && (quoted.kind === 'sticker' || quoted.kind === 'image' || quoted.kind === 'video') && link) {
      try {
        const visual = await toStickerVisual(quoted);
        const fetched = await fetchAudioBuffer(link);
        const audio = await buildVoiceNote(ctx.sock, fetched.buffer, fetched.ext || 'mp3', 15);
        await sendAudioSticker(ctx.sock, ctx.chatId, visual.buffer, visual.animated, audio);
      } catch (error) {
        await ctx.reply(`Warning: ${error?.message || error}`);
      }
      return;
    }

    if (quoted && (quoted.kind === 'sticker' || quoted.kind === 'image' || quoted.kind === 'video') && link && isSocialUrl(link)) {
      try {
        const visual = await toStickerVisual(quoted);
        const { buffer } = await downloadMedia(link);
        const audio = await buildVoiceNote(ctx.sock, buffer, 'mp4', 15);
        await sendAudioSticker(ctx.sock, ctx.chatId, visual.buffer, visual.animated, audio);
      } catch (error) {
        await ctx.reply(`Warning: ${error?.message || error}`);
      }
      return;
    }

    if (quoted && (quoted.kind === 'sticker' || quoted.kind === 'image') && !current && !link) {
      try {
        const visual = await toStickerVisual(quoted);
        const sent = await ctx.sock.sendMessage(
          ctx.chatId,
          { text: 'Reply to this message with an audio link or a voice note to add sound.' },
          { quoted: ctx.message },
        );
        if (sent?.key?.id) {
          setPendingSaudio(`${ctx.chatId}:${sent.key.id}`, {
            chatId: ctx.chatId,
            userId: ctx.userId,
            stickerBuffer: visual.buffer,
            animated: visual.animated,
          });
        }
      } catch (error) {
        await ctx.reply(`Warning: ${error?.message || error}`);
      }
      return;
    }

    if (current && current.kind === 'audio' && !quoted) {
      await ctx.reply('Reply to a sticker (or image) with an audio/video and .saudio.');
      return;
    }

    await ctx.reply(
      'Usage: reply to a sticker with an audio/video file captioned .saudio, or send a video captioned .saudio, or use .saudio <link>.',
    );
  },
};