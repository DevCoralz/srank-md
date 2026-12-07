const MAP = {
  a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ғ', g: 'ɢ', h: 'ʜ',
  i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ',
  q: 'ǫ', r: 'ʀ', s: 'ꜱ', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x',
  y: 'ʏ', z: 'ᴢ',
};

export function toTinyCaps(text) {
  return String(text).replace(/[a-zA-Z]/g, (ch) => MAP[ch.toLowerCase()] || ch);
}

export function styleText(text) {
  if (typeof text !== 'string') return text;
  const urlRegex = /https?:\/\/\S+/g;
  const parts = text.split(urlRegex);
  const urls = text.match(urlRegex) || [];
  let result = '';
  let urlIndex = 0;
  for (let i = 0; i < parts.length; i++) {
    result += toTinyCaps(parts[i]);
    if (i < parts.length - 1) {
      result += urls[urlIndex++] || '';
    }
  }
  return result;
}

export default { toTinyCaps, styleText };
