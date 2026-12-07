import { downloadContentFromMessage } from '@whiskeysockets/baileys';

const MEDIA_KEYS = ['imageMessage', 'videoMessage', 'stickerMessage', 'audioMessage', 'documentMessage'];

function contextOf(message) {
  const content = message?.message || {};
  return (
    content.extendedTextMessage?.contextInfo ||
    content.imageMessage?.contextInfo ||
    content.videoMessage?.contextInfo ||
    content.audioMessage?.contextInfo ||
    content.documentMessage?.contextInfo ||
    null
  );
}

export function quotedMedia(message) {
  const quoted = contextOf(message)?.quotedMessage;
  if (!quoted) return null;

  const key = MEDIA_KEYS.find((name) => quoted[name]);
  if (!key) return null;

  return {
    kind: key.replace('Message', '').toLowerCase(),
    node: quoted[key],
    mimetype: quoted[key].mimetype || '',
    fileName: quoted[key].fileName || '',
  };
}

export async function downloadQuoted(message) {
  const media = quotedMedia(message);
  if (!media) return null;

  const stream = await downloadContentFromMessage(media.node, media.kind);
  const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);

  return { ...media, buffer: Buffer.concat(chunks) };
}

export function currentMedia(message) {
  const content = message?.message || {};
  const key = MEDIA_KEYS.find((name) => content[name]);
  if (!key) return null;
  return {
    kind: key.replace('Message', '').toLowerCase(),
    node: content[key],
    mimetype: content[key].mimetype || '',
    fileName: content[key].fileName || '',
  };
}

export async function downloadCurrent(message) {
  const media = currentMedia(message);
  if (!media) return null;
  const stream = await downloadContentFromMessage(media.node, media.kind);
  const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  return { ...media, buffer: Buffer.concat(chunks) };
}

export function firstUrl(text) {
  const match = String(text || '').match(/https?:\/\/\S+/i);
  return match ? match[0] : null;
}
