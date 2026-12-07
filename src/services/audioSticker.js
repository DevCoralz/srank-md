import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import ffmpegPath from 'ffmpeg-static';
import {
  proto,
  prepareWAMessageMedia,
  generateWAMessage,
} from 'baileys-theme';

import { installSoundStickerCodec, registerPendingSoundSticker } from './soundStickerWire.js';
import { buildWhatsAppStickerMeta, injectWhatsAppExif } from './stickerWebp.js';
import { downloadMedia } from './ytdlp.js';
import { firstUrl, downloadCurrent } from './media.js';

const run = promisify(execFile);
const AUDIO_LIMIT_SEC = 25;

async function tempFile(extension) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'srank-'));
  return path.join(dir, `file.${extension}`);
}

async function ffmpeg(args) {
  if (!ffmpegPath) throw new Error('ffmpeg is not available on this host.');
  await run(ffmpegPath, ['-y', ...args], { maxBuffer: 64 * 1024 * 1024, timeout: 120_000 });
}

async function runFfmpeg(inputBuffer, inExt, outExt, args) {
  const tag = crypto.randomBytes(6).toString('hex');
  const src = path.join(os.tmpdir(), `aud_${tag}.${inExt}`);
  const dst = path.join(os.tmpdir(), `aud_${tag}_out.${outExt}`);
  const dir = path.dirname(src);
  await fs.mkdir(dir, { recursive: true });
  try {
    await fs.writeFile(src, inputBuffer);
    await run(ffmpegPath, ['-y', '-i', src, ...args, dst], { maxBuffer: 32 * 1024 * 1024 });
    const data = await fs.readFile(dst);
    return data;
  } finally {
    await fs.unlink(src).catch(() => {});
    await fs.unlink(dst).catch(() => {});
  }
}

export async function imageToWebp(buffer) {
  return sharp(buffer)
    .resize(512, 512, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 90 })
    .toBuffer();
}

export async function videoToWebp(buffer) {
  const input = await tempFile('mp4');
  const output = input.replace(/\.mp4$/, '.webp');
  await fs.writeFile(input, buffer);
  await ffmpeg([
    '-t', '10',
    '-i', input,
    '-vf', 'scale=320:320:force_original_aspect_ratio=decrease,fps=10',
    '-c:v', 'libwebp',
    '-lossless', '0',
    '-q:v', '60',
    '-loop', '0',
    '-an',
    output,
  ]);
  const result = await fs.readFile(output);
  await fs.rm(path.dirname(input), { recursive: true, force: true });
  return result;
}

export async function buildVoiceNote(sock, buffer, ext, fallbackSec = 0) {
  const data = await runFfmpeg(buffer, ext, 'ogg', [
    '-vn',
    '-map', '0:a:0',
    '-t', String(Math.min(AUDIO_LIMIT_SEC, 15)),
    '-af', 'aresample=48000:async=1:first_pts=0',
    '-c:a', 'libopus',
    '-b:a', '32k',
    '-vbr', 'on',
    '-compression_level', '10',
    '-ac', '1',
    '-ar', '48000',
    '-application', 'audio',
    '-avoid_negative_ts', 'make_zero',
    '-f', 'ogg',
  ]);

  if (!data || data.length < 200) throw new Error('Audio is empty or too short.');

  let probed = 0;
  try {
    const tag = crypto.randomBytes(6).toString('hex');
    const src = path.join(os.tmpdir(), `probe_${tag}.${ext}`);
    await fs.writeFile(src, buffer);
    let stderr = '';
    try {
      await run(ffmpegPath, ['-i', src], { maxBuffer: 8 * 1024 * 1024 });
    } catch (e) {
      stderr = String(e?.stderr || '');
    }
    await fs.unlink(src).catch(() => {});
    const m = stderr.match(/Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/);
    if (m) probed = parseInt(m[1], 10) * 3600 + parseInt(m[2], 10) * 60 + parseFloat(m[3]);
  } catch {
  }
  const effective = probed > 0 ? Math.min(probed, AUDIO_LIMIT_SEC) : Math.min(fallbackSec || AUDIO_LIMIT_SEC, AUDIO_LIMIT_SEC);
  const seconds = Math.max(1, Math.round(effective));

  const { audioMessage } = await prepareWAMessageMedia(
    { audio: data, mimetype: 'audio/ogg; codecs=opus', ptt: false, seconds },
    { upload: sock.waUploadToServer },
  );

  audioMessage.seconds = seconds;
  audioMessage.ptt = false;
  audioMessage.mimetype = 'audio/ogg; codecs=opus';

  if (!audioMessage.waveform?.length) {
    audioMessage.waveform = Buffer.from(
      Array.from({ length: 64 }, (_, i) => 18 + (data[(i * 19 + 7) % data.length] % 76)),
    );
  }

  return {
    audioMessage,
    buffer: data,
    seconds,
    mimetype: 'audio/ogg; codecs=opus',
    soundSha256: crypto.createHash('sha256').update(data).digest('base64'),
  };
}

export function patchProtobuf(protoRoot) {
  try {
    installSoundStickerCodec(protoRoot || proto);
  } catch {
  }
}

export async function sendAudioSticker(sock, chatId, stickerBuffer, animated, audio = null, opts = {}) {
  installSoundStickerCodec(proto);

  const userJid = sock?.authState?.creds?.me?.id || sock?.user?.id;
  if (!userJid) throw new Error('Baileys socket is missing authenticated userJid.');

  let webpBuffer = stickerBuffer;
  let audioBytes = null;
  let audioSeconds = 5;
  let preparedAudioMsg = null;
  let computedSoundSha256 = null;

  if (audio) {
    const audioBuffer = audio.buffer || audio.audioBuffer;
    if (!audioBuffer) throw new Error('Audio buffer missing.');
    const soundSha256 = audio.soundSha256 || crypto.createHash('sha256').update(audioBuffer).digest('base64');
    computedSoundSha256 = soundSha256;
    const meta = buildWhatsAppStickerMeta({ emojis: ['🔊'], soundSha256 });
    const durMs = animated
      ? 0
      : Math.max(500, Math.min(10000, Math.round((audio.seconds || 5) * 1000)));
    webpBuffer = injectWhatsAppExif(stickerBuffer, meta, { forceAnimatedDurationMs: durMs });

    const audioPrepared = await prepareWAMessageMedia(
      {
        audio: audioBuffer,
        mimetype: audio.mimetype || 'audio/ogg; codecs=opus',
        ptt: false,
        ...(audio.seconds != null ? { seconds: audio.seconds } : {}),
      },
      { upload: sock.waUploadToServer },
    );
    const audioMsg = audioPrepared.audioMessage;
    preparedAudioMsg = audioMsg;
    audioBytes = proto.Message.AudioMessage.encode(audioMsg).finish();
    audioSeconds = audio.seconds || audioMsg?.seconds || 5;
  }

  const stickerContent = {
    sticker: webpBuffer,
    width: 512,
    height: 512,
    isAnimated: Boolean(animated),
    mimetype: 'image/webp',
  };

  const fullMsg = await generateWAMessage(chatId, stickerContent, {
    userJid,
    upload: sock.waUploadToServer,
  });

  if (fullMsg?.message?.stickerMessage) {
    fullMsg.message.stickerMessage.isAnimated = Boolean(animated);
    fullMsg.message.stickerMessage.stickerSentTs = Date.now();
    if (audioBytes) {
      registerPendingSoundSticker(fullMsg.message.stickerMessage, {
        audioBytes,
        premium: opts?.premium ? 1 : 0,
        emojis: '🔊',
      });
    }
  }

  await sock.relayMessage(chatId, fullMsg.message, {
    messageId: fullMsg.key.id,
  });

  if (audioBytes && fullMsg?.key?.id) {
    try {
      const { cacheSoundStickerAudio, cacheSoundStickerAudioBySha } = await import('./soundStickerWire.js');
      if (preparedAudioMsg) {
        cacheSoundStickerAudio(fullMsg.key.id, preparedAudioMsg, animated);
        const soundSha256 = computedSoundSha256 || audio?.soundSha256 || null;
        if (soundSha256) cacheSoundStickerAudioBySha(soundSha256, preparedAudioMsg, animated);
      }
    } catch {}
  }

  return { messageId: fullMsg.key.id, hasAudio: Boolean(audioBytes), audioSeconds };
}

export function installPremiumStickerCodec(protoRoot) {
  const root = protoRoot || proto;
  const Msg = root?.Message;
  if (!Msg?.StickerMessage || Msg.StickerMessage.__premiumPatched) return;
  const orig = Msg.StickerMessage.encode;
  Msg.StickerMessage.encode = function (m, w) {
    const writer = orig.call(this, m, w);
    if (m && m.premium) {
      writer.uint32((24 << 3) | 0).uint32(Number(m.premium) >>> 0);
    }
    return writer;
  };
  Msg.StickerMessage.__premiumPatched = true;
}

export async function sendPremiumSticker(sock, chatId, stickerBuffer) {
  installPremiumStickerCodec(proto);
  const userJid = sock?.authState?.creds?.me?.id || sock?.user?.id;
  if (!userJid) throw new Error('Baileys socket is missing authenticated userJid.');

  const stickerContent = {
    sticker: stickerBuffer,
    width: 512,
    height: 512,
    mimetype: 'image/webp',
  };

  const fullMsg = await generateWAMessage(chatId, stickerContent, {
    userJid,
    upload: sock.waUploadToServer,
  });

  if (fullMsg?.message?.stickerMessage) {
    fullMsg.message.stickerMessage.premium = 1;
    fullMsg.message.stickerMessage.stickerSentTs = Date.now();
  }

  await sock.relayMessage(chatId, fullMsg.message, {
    messageId: fullMsg.key.id,
  });
  return { messageId: fullMsg.key.id };
}

export { proto };

const pendingSaudio = new Map();

export function setPendingSaudio(key, data) {
  pendingSaudio.set(key, { ...data, expiresAt: data.expiresAt || Date.now() + 300000 });
}

export function getPendingSaudio(key) {
  const entry = pendingSaudio.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    pendingSaudio.delete(key);
    return null;
  }
  return entry;
}

export function deletePendingSaudio(key) {
  pendingSaudio.delete(key);
}

function isSocialUrl(url) {
  return /tiktok\.com|instagram\.com|instagr\.am|facebook\.com|fb\.watch|fb\.com/i.test(String(url || ''));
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

async function fetchAudioBuffer(url) {
  if (isSocialUrl(url)) {
    const { buffer } = await downloadMedia(url);
    return { buffer, ext: 'mp4', isVideo: true };
  }
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Could not download audio: HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  return { buffer: buf, ext: guessExt(url, res.headers.get('content-type')), isVideo: false };
}

export async function handlePendingSaudio(runtime, message, ctx) {
  const chatId = ctx.chatId;
  const contextInfo =
    message?.message?.extendedTextMessage?.contextInfo ||
    message?.message?.imageMessage?.contextInfo ||
    message?.message?.videoMessage?.contextInfo ||
    message?.message?.audioMessage?.contextInfo ||
    message?.message?.documentMessage?.contextInfo ||
    null;
  const stanzaId = contextInfo?.stanzaId;
  if (!stanzaId) return false;
  const key = `${chatId}:${stanzaId}`;
  const pending = getPendingSaudio(key);
  if (!pending) return false;

  if (pending.userId && ctx.userId && pending.userId !== ctx.userId && !ctx.isOwner) return false;

  let audioBuffer = null;
  let ext = 'ogg';
  let isVideo = false;

  const currentMedia = await downloadCurrent(message).catch(() => null);
  if (currentMedia && currentMedia.kind === 'audio') {
    audioBuffer = currentMedia.buffer;
    ext = 'ogg';
  } else if (currentMedia && currentMedia.kind === 'video') {
    audioBuffer = currentMedia.buffer;
    ext = 'mp4';
    isVideo = true;
  } else if (currentMedia && currentMedia.kind === 'sticker') {
    try {
      const { extractSoundStickerInfo, getSoundStickerAudio, getSoundStickerAudioBySha } = await import('./soundStickerWire.js');
      const info = extractSoundStickerInfo(message);
      let audioMsg = info?.audioMessage || null;
      if (!audioMsg || !(audioMsg.url || audioMsg.directPath)) {
        const cached = getSoundStickerAudio(contextInfo?.stanzaId);
        if (cached?.audioMessage) audioMsg = cached.audioMessage;
      }
      if (!audioMsg || !(audioMsg.url || audioMsg.directPath)) {
        try {
          const { extractWhatsAppExifMeta } = await import('./stickerWebp.js');
          const meta = extractWhatsAppExifMeta(currentMedia.buffer);
          const sha = meta?.['sound-sha256'] || meta?.['soundSha256'];
          if (sha) {
            const cached = getSoundStickerAudioBySha(sha);
            if (cached?.audioMessage) audioMsg = cached.audioMessage;
          }
        } catch {}
      }
      if (audioMsg && (audioMsg.url || audioMsg.directPath)) {
        const stream = await downloadContentFromMessage(audioMsg, 'audio');
        const chunks = [];
        for await (const c of stream) chunks.push(c);
        audioBuffer = Buffer.concat(chunks);
        ext = 'ogg';
      }
    } catch {}
  } else {
    const text = (ctx.text || '').trim();
    const url = firstUrl(text);
    if (url) {
      const fetched = await fetchAudioFromUrlSafe(url);
      audioBuffer = fetched.buffer;
      ext = fetched.ext;
      isVideo = fetched.isVideo;
    }
  }

  if (!audioBuffer) {
    await ctx.reply('Reply with an audio link or a voice note to add sound.').catch(() => {});
    return true;
  }

  try {
    const audio = await buildVoiceNote(ctx.sock, audioBuffer, ext || 'mp3', 15);
    await sendAudioSticker(ctx.sock, ctx.chatId, pending.stickerBuffer, pending.animated, audio);
  } catch (error) {
    await ctx.reply(`Warning: ${error?.message || error}`).catch(() => {});
  } finally {
    deletePendingSaudio(key);
  }
  return true;
}

async function fetchAudioFromUrlSafe(url) {
  return fetchAudioBuffer(url);
}
