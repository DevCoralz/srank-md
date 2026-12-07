import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import ffmpegPath from 'ffmpeg-static';
import { logger } from '../core/logger.js';

export function youtubeCookiesPath() {
  const candidates = [
    process.env.YOUTUBE_COOKIES,
    process.env.YT_COOKIES,
    process.env.YT_COOKIES_FILE,
    'data/youtube_cookies.txt',
    'youtube_cookies.txt',
    'cookies.txt',
  ].filter(Boolean);
  for (const p of candidates) {
    try {
      if (existsSync(p)) return p;
    } catch {}
  }
  return null;
}

export function youtubeAuthArgs() {
  const args = ['--remote-components', 'ejs:github', '--js-runtimes', 'node'];
  const cookies = youtubeCookiesPath();
  if (cookies) args.push('--cookies', cookies);
  return args;
}

const run = promisify(execFile);
const BIN_DIR = path.resolve('bin');
const BIN = path.join(BIN_DIR, 'yt-dlp');
const DOWNLOAD_URL = 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp';

let binaryPromise = null;

export async function getYtDlpBinary() {
  return ensureBinary();
}

async function ensureBinary() {
  if (existsSync(BIN)) return BIN;
  if (binaryPromise) return binaryPromise;

  binaryPromise = (async () => {
    logger.system('Downloading yt-dlp binary (first run)...');
    await fs.mkdir(BIN_DIR, { recursive: true });
    const response = await fetch(DOWNLOAD_URL, { redirect: 'follow' });
    if (!response.ok) throw new Error(`yt-dlp download failed: HTTP ${response.status}`);
    await fs.writeFile(BIN, Buffer.from(await response.arrayBuffer()));
    await fs.chmod(BIN, 0o755);
    return BIN;
  })();

  try {
    return await binaryPromise;
  } catch (error) {
    binaryPromise = null;
    throw error;
  }
}

const MAX_BYTES = 64 * 1024 * 1024;

/**
 * Downloads a URL with yt-dlp and returns the file as a buffer.
 * @param {string} url
 * @param {{ audio?: boolean, maxHeight?: number }} options
 */
export async function downloadMedia(url, { audio = false, maxHeight = 720 } = {}) {
  const bin = await ensureBinary();
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'srank-dl-'));
  const template = path.join(dir, audio ? 'audio.%(ext)s' : 'video.%(ext)s');

  const args = [
    '--no-playlist',
    '--no-warnings',
    '--restrict-filenames',
    '--max-filesize', '64M',
    '-o', template,
    '--print', 'after_move:filepath',
    '--print', '%(title)s',
    ...youtubeAuthArgs(),
  ];

  if (ffmpegPath) args.push('--ffmpeg-location', ffmpegPath);
  if (audio) {
    args.push('-x', '--audio-format', 'mp3');
  } else {
    args.push(
      '-f', `bv*[height<=${maxHeight}]+ba/b[height<=${maxHeight}]/b`,
      '--merge-output-format', 'mp4',
    );
  }
  args.push(url);

  const { stdout } = await run(bin, args, { maxBuffer: 8 * 1024 * 1024, timeout: 240_000 });
  const lines = stdout.trim().split('\n').filter(Boolean);
  const file = lines.find((line) => line.startsWith(dir));

  if (!file) throw new Error('yt-dlp did not return a file.');

  const buffer = await fs.readFile(file);
  if (buffer.length > MAX_BYTES) {
    await fs.rm(dir, { recursive: true, force: true });
    throw new Error('That file is larger than 64 MB.');
  }

  const title = lines[lines.length - 1] || path.basename(file);
  await fs.rm(dir, { recursive: true, force: true });
  return { buffer, title, size: buffer.length };
}
