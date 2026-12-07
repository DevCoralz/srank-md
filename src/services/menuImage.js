import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { config } from '../config/index.js';

const cache = new Map(); // filePath -> { mtime, buffer }
const thumbnails = new Map(); // filePath -> { mtime, buffer }

function fileMtime(file) {
  try { return fs.statSync(file).mtimeMs; } catch { return null; }
}

/**
 * Returns the menu image as a PNG/JPEG buffer, rendering the SVG asset when
 * the configured file is a vector. Cached per process, invalidated when the
 * source file changes on disk so an updated image shows without a restart.
 */
export async function menuImageBuffer() {
  const file = path.resolve(config.menuImage);
  const mtime = fileMtime(file);
  if (mtime === null) return null;

  const cached = cache.get(file);
  if (cached && cached.mtime === mtime) return cached.buffer;

  const isSvg = path.extname(file).toLowerCase() === '.svg';
  const buffer = isSvg
    ? await sharp(fs.readFileSync(file), { density: 110 }).png({ compressionLevel: 9 }).toBuffer()
    : fs.readFileSync(file);

  cache.set(file, { mtime, buffer });
  return buffer;
}

/**
 * 200×200 jpeg preview used as the card thumbnail (WhatsApp externalAdReply
 * and the compact Telegram photo). Same crop/quality Azula uses.
 */
export async function menuThumbnail() {
  const file = path.resolve(config.menuImage);
  const mtime = fileMtime(file);
  if (mtime === null) return null;

  const cached = thumbnails.get(file);
  if (cached && cached.mtime === mtime) return cached.buffer;

  const source = await menuImageBuffer();
  if (!source) return null;

  try {
    const thumbnail = await sharp(source).resize(200, 200, { fit: 'cover' }).jpeg({ quality: 70 }).toBuffer();
    thumbnails.set(file, { mtime, buffer: thumbnail });
    return thumbnail;
  } catch {
    return null;
  }
}
