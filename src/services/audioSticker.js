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
  generateMessageID,
} from '@whiskeysockets/baileys';

const run = promisify(execFile);
const AUDIO_LIMIT_SEC = 20;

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
    '-t', String(AUDIO_LIMIT_SEC),
    '-i', input,
    '-vf', 'scale=512:512:force_original_aspect_ratio=decrease,fps=12',
    '-c:v', 'libwebp',
    '-lossless', '0',
    '-q:v', '70',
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
    '-t', String(AUDIO_LIMIT_SEC),
    '-af', 'aresample=48000:async=1:first_pts=0',
    '-c:a', 'libopus',
    '-b:a', '48k',
    '-vbr', 'on',
    '-compression_level', '10',
    '-ac', '1',
    '-ar', '48000',
    '-application', 'audio',
    '-avoid_negative_ts', 'make_zero',
    '-f', 'ogg',
  ]);

  if (!data || data.length < 200) throw new Error('Audio is empty or too short.');

  const { audioMessage } = await prepareWAMessageMedia(
    { audio: data, mimetype: 'audio/ogg; codecs=opus', ptt: true },
    { upload: sock.waUploadToServer },
  );

  audioMessage.seconds = Math.max(1, Math.min(AUDIO_LIMIT_SEC, Math.round(fallbackSec || 5)));
  audioMessage.ptt = true;
  audioMessage.mimetype = 'audio/ogg; codecs=opus';

  if (!audioMessage.waveform?.length) {
    audioMessage.waveform = Buffer.from(
      Array.from({ length: 64 }, (_, i) => 18 + (data[(i * 19 + 7) % data.length] % 76)),
    );
  }
  return audioMessage;
}

export function patchProtobuf(protoRoot) {
  const Msg = protoRoot?.Message;
  if (!Msg || Msg.__audioStickerPatched) return;

  if (Msg.StickerMessage) {
    const origStickerFromObject = Msg.StickerMessage.fromObject;
    if (typeof origStickerFromObject === 'function') {
      Msg.StickerMessage.fromObject = function (obj) {
        const out = origStickerFromObject.call(this, obj);
        if (obj?.audioMessage) out.audioMessage = obj.audioMessage;
        return out;
      };
    }
  }

  const origMessageFromObject = Msg.fromObject;
  if (typeof origMessageFromObject === 'function') {
    Msg.fromObject = function (obj) {
      const out = origMessageFromObject.call(this, obj);
      if (obj?.audioStickerMessage) {
        const inner = obj.audioStickerMessage.message || obj.audioStickerMessage;
        const innerAudio = obj.audioStickerMessage.message?.stickerMessage?.audioMessage;
        if (inner?.stickerMessage && innerAudio) inner.stickerMessage.audioMessage = innerAudio;
        out.audioStickerMessage = { message: inner };
        delete out.stickerMessage;
        if (inner) Object.setPrototypeOf(out, inner);
      }
      return out;
    };
  }

  Msg.__audioStickerPatched = true;
}

export async function sendAudioSticker(sock, chatId, stickerBuffer, animated, audioMessage) {
  patchProtobuf(proto);

  const prepared = await prepareWAMessageMedia(
    { sticker: stickerBuffer, isAnimated: animated },
    { upload: sock.waUploadToServer },
  );
  prepared.stickerMessage.isAnimated = Boolean(animated);
  prepared.stickerMessage.audioMessage = audioMessage;

  const messageId = generateMessageID();
  await sock.relayMessage(
    chatId,
    {
      __proto__: prepared,
      audioStickerMessage: { message: prepared },
      messageContextInfo: { messageSecret: crypto.randomBytes(32) },
    },
    { messageId },
  );
}

export { proto };
