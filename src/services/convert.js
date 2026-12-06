import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import sharp from 'sharp';
import ffmpegPath from 'ffmpeg-static';

const run = promisify(execFile);

async function tempFile(extension) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'srank-'));
  return path.join(dir, `file.${extension}`);
}

async function ffmpeg(args) {
  if (!ffmpegPath) throw new Error('ffmpeg is not available on this host.');
  await run(ffmpegPath, ['-y', ...args], { maxBuffer: 64 * 1024 * 1024, timeout: 120_000 });
}

/** Static image → WhatsApp sticker (512px webp). */
export async function imageToSticker(buffer) {
  return sharp(buffer)
    .resize(512, 512, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 90 })
    .toBuffer();
}

/** Short video → animated webp sticker. */
export async function videoToSticker(buffer) {
  const input = await tempFile('mp4');
  const output = input.replace(/\.mp4$/, '.webp');
  await fs.writeFile(input, buffer);

  await ffmpeg([
    '-t', '6',
    '-i', input,
    '-vf', 'scale=320:320:force_original_aspect_ratio=decrease,fps=15',
    '-c:v', 'libwebp',
    '-lossy', '1',
    '-b:v', '250k',
    '-loop', '0',
    '-an',
    output,
  ]);

  const result = await fs.readFile(output);
  await fs.rm(path.dirname(input), { recursive: true, force: true });
  return result;
}

/** Sticker / webp / any image → png. */
export async function toPng(buffer) {
  return sharp(buffer, { animated: false }).png().toBuffer();
}

/** Audio or video buffer → mp3. */
export async function toMp3(buffer, extension = 'ogg') {
  const input = await tempFile(extension);
  const output = input.replace(/\.[a-z0-9]+$/i, '.mp3');
  await fs.writeFile(input, buffer);

  await ffmpeg(['-i', input, '-vn', '-acodec', 'libmp3lame', '-q:a', '4', output]);

  const result = await fs.readFile(output);
  await fs.rm(path.dirname(input), { recursive: true, force: true });
  return result;
}
