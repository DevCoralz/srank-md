import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { config } from '../config/index.js';

const cache = new Map(); // filePath -> Buffer

/**
 * Returns the menu image as a PNG/JPEG buffer, rendering the SVG asset when
 * the configured file is a vector. Cached per process.
 */
export async function menuImageBuffer() {
  const file = path.resolve(config.menuImage);
  if (cache.has(file)) return cache.get(file);

  if (!fs.existsSync(file)) return null;

  const isSvg = path.extname(file).toLowerCase() === '.svg';
  const buffer = isSvg
    ? await sharp(fs.readFileSync(file), { density: 110 }).png({ compressionLevel: 9 }).toBuffer()
    : fs.readFileSync(file);

  cache.set(file, buffer);
  return buffer;
}
