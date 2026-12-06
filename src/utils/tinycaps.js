/** Unicode small-caps ("TinyCaps") styling used across the bot's UI. */
const SMALL_CAPS = {
  a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ғ', g: 'ɢ', h: 'ʜ', i: 'ɪ',
  j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ',
  s: 'ꜱ', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ',
};

/**
 * Converts letters to small caps. HTML tags are left untouched so the result
 * still works with Telegram's HTML parse mode.
 */
export function tinyCaps(text) {
  let out = '';
  let inTag = false;
  for (const char of String(text ?? '')) {
    if (char === '<') inTag = true;
    if (inTag) {
      out += char;
      if (char === '>') inTag = false;
      continue;
    }
    out += SMALL_CAPS[char.toLowerCase()] ?? char;
  }
  return out;
}

/** Telegram quote block — the bot's card style. */
export function quote(html) {
  return `<blockquote>${html}</blockquote>`;
}

/** Side-line box: ╭──── / │ line / ╰────, wrapped in <pre> by default. */
export function box(html, rule = 12, pre = true) {
  const top = `╭${'─'.repeat(rule)}`;
  const bottom = `╰${'─'.repeat(rule)}`;
  const body = String(html).split('\n').map((line) => `│${line}`).join('\n');
  const framed = `${top}\n${body}\n${bottom}`;
  return pre ? `<pre>${framed}</pre>` : framed;
}

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}
