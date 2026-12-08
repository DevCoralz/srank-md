/** Unicode small-caps ("TinyCaps") styling used across the bot's UI. */

// Build blackletter (Fraktur) map programmatically.
const BLACKLETTER = {};
const frakturCaps = {
  A:'\u{1D504}',B:'\u{1D505}',D:'\u{1D507}',E:'\u{1D508}',F:'\u{1D509}',G:'\u{1D50A}',
  J:'\u{1D50D}',K:'\u{1D50E}',L:'\u{1D50F}',M:'\u{1D510}',N:'\u{1D511}',O:'\u{1D512}',
  P:'\u{1D513}',Q:'\u{1D514}',S:'\u{1D516}',T:'\u{1D517}',U:'\u{1D518}',V:'\u{1D519}',
  W:'\u{1D51A}',X:'\u{1D51B}',Y:'\u{1D51C}',
  C:'\u212D',H:'\u210C',I:'\u2111',R:'\u211C',Z:'\u2128',
};
const frakturSmall = {};
const smallBase = 0x1D51E;
for (let i=0;i<26;i++) {
  const ch = String.fromCharCode(97+i);
  // map a-z to fraktur small: a=0x1D51E
  frakturSmall[ch] = String.fromCodePoint(smallBase+i);
}
for (const [k,v] of Object.entries(frakturCaps)) BLACKLETTER[k] = v;
for (const [k,v] of Object.entries(frakturSmall)) BLACKLETTER[k] = v;

export function blackletter(text) {
  let out = '';
  for (const char of String(text ?? '')) {
    if (/[a-zA-Z]/.test(char)) {
      out += BLACKLETTER[char] ?? char;
    } else {
      out += char;
    }
  }
  return out;
}
const SMALL_CAPS = {
  a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ғ', g: 'ɢ', h: 'ʜ', i: 'ɪ',
  j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ',
  s: 'ꜱ', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ',
};

/** Converts every letter to small caps, markup included. */
export function toTinyCaps(text) {
  return String(text ?? '').replace(/[a-zA-Z]/g, (char) => SMALL_CAPS[char.toLowerCase()] ?? char);
}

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

// Tokens that must survive styling byte-for-byte: links, code blocks and any
// inline HTML. Values inside them (pairing codes, ids) stay copyable as-is.
const PROTECTED =
  /https?:\/\/\S+|<code\b[^>]*>[\s\S]*?<\/code>|<pre\b[^>]*>[\s\S]*?<\/pre>|`[^`]*`|<[^>]+>/gi;

/**
 * Global tiny-caps styling applied to all outgoing messages. Content of
 * <code>, <pre>, backticks and URLs is never transformed.
 */
export function styleText(text) {
  if (typeof text !== 'string') return text;

  let out = '';
  let last = 0;
  PROTECTED.lastIndex = 0;
  for (let match = PROTECTED.exec(text); match; match = PROTECTED.exec(text)) {
    out += toTinyCaps(text.slice(last, match.index));
    out += match[0];
    last = match.index + match[0].length;
  }
  return out + toTinyCaps(text.slice(last));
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

export default { toTinyCaps, tinyCaps, styleText, quote, box, escapeHtml, blackletter };
