import { config } from '../config/index.js';
import { dispatcher } from '../handlers/dispatcher.js';
import { sessionManager } from '../core/sessionManager.js';
import { escapeHtml, tinyCaps } from '../utils/tinycaps.js';

export const CATEGORIES = {
  general: `🧭 ${tinyCaps('general')}`,
  media: `🎨 ${tinyCaps('media')}`,
  downloads: `📥 ${tinyCaps('downloads')}`,
  admin: `🛡️ ${tinyCaps('admin')}`,
  ai: `🤖 ${tinyCaps('ai')}`,
  session: `🔗 ${tinyCaps('sessions')}`,
  owner: `👑 ${tinyCaps('owner')}`,
  stats: `📊 ${tinyCaps('stats')}`,
  tools: `🛠️ ${tinyCaps('tools')}`,
};

const RULE = '───────────────────';

/** Escapes a dynamic value for Telegram HTML; WhatsApp gets it verbatim. */
function plain(platform, value) {
  return platform === 'telegram' ? escapeHtml(tinyCaps(value)) : String(value ?? '');
}

function bold(platform, text) {
  return platform === 'telegram' ? `<b>${text}</b>` : `*${text}*`;
}

/**
 * Azula-style card: `┌───⭓ title ⭓───` head, bold `│` gutter, `└───⭓` foot.
 * Rows must already be formatted (they may contain <b> on Telegram).
 */
export function card(platform, title, rows) {
  const top = title ? `┌───⭓ ${title} ⭓───` : `┌${RULE}⭓`;
  const bottom = `└${RULE}⭓`;
  const gutter = bold(platform, '│');
  return [bold(platform, top), ...rows.map((row) => `${gutter} ${row}`), bold(platform, bottom)].join('\n');
}

function categoryGroups(platform, ctx) {
  const visible = dispatcher.all(platform).filter((cmd) => !cmd.ownerOnly || ctx.isOwner);
  const groups = new Map();
  for (const command of visible) {
    const key = command.category in CATEGORIES ? command.category : 'general';
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(command);
  }
  return groups;
}

/** `25 commands • December 7, 2026` — the externalAdReply card subtitle. */
export function commandSummary(ctx, platform = 'whatsapp') {
  const groups = categoryGroups(platform, ctx);
  const count = [...groups.values()].reduce((total, list) => total + list.length, 0);
  const date = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  return tinyCaps(`${count} commands`) + ` • ${date}`;
}

function activeSessionCount() {
  return sessionManager.list().filter((session) => session.connected).length;
}

function headerRows(ctx, platform) {
  const rows = [
    `👤 ${tinyCaps('user')} : ${plain(platform, ctx.senderName)}`,
    `👑 ${tinyCaps('owner')} : ${plain(platform, config.ownerName)}`,
    `📱 ${tinyCaps('platform')} : ${platform === 'telegram' ? 'Telegram' : 'WhatsApp'}`,
    `⚙️ ${tinyCaps('type')} : Node.js`,
    `🔑 ${tinyCaps('prefix')} : ${plain(platform, ctx.prefix)}`,
    `🟢 ${tinyCaps('status')} : ${tinyCaps('active')}`,
    `📦 ${tinyCaps('version')} : ${config.version}`,
  ];

  if (platform === 'telegram') {
    rows.push(`🔗 ${tinyCaps('sessions')} : ${activeSessionCount()}/${config.maxSessions}`);
  } else {
    rows.push(`🔗 ${tinyCaps('session')} : ${plain(platform, ctx.sessionId)}`);
    rows.push(`🎛️ ${tinyCaps('mode')} : ${tinyCaps(ctx.settings.mode)}`);
  }
  return rows;
}

function footerRows(platform) {
  // The handle must stay verbatim so it remains a real, tappable @username.
  const handle = platform === 'telegram' ? escapeHtml(config.ownerTelegram) : config.ownerTelegram;
  return [`🤖 ${tinyCaps(config.botName)}`, `⚡ ${tinyCaps('powered by')} ${handle}`];
}

/** One line per category: label, command count and the command that opens it. */
export function categoryIndexRows(ctx, platform) {
  const rows = [...categoryGroups(platform, ctx).entries()].map(
    ([key, list]) => `${CATEGORIES[key]}  ·  ${bold(platform, list.length)}  ·  ${ctx.prefix}${key}`,
  );
  return rows;
}

export function categoryIndexCard(ctx, platform) {
  return [
    card(platform, `📂 ${tinyCaps('categories')}`, categoryIndexRows(ctx, platform)),
    '',
    `${tinyCaps('home')} : ${ctx.prefix}menu`,
  ].join('\n');
}

/** Formatted command rows for one category (`[]` when it has none). */
export function categoryRows(ctx, platform, category) {
  const key = String(category || '').toLowerCase();
  const list = categoryGroups(platform, ctx).get(key);
  if (!list) return [];

  return list.map((cmd) => {
    const name = bold(platform, `${ctx.prefix}${cmd.name}`);
    return `◈ ${name} – ${plain(platform, cmd.description || '')}`;
  });
}

/** Home menu: header card, category index, footer — identical on both platforms. */
export function menuCard(ctx, platform) {
  const groups = categoryGroups(platform, ctx);
  const shortcuts = [...groups.keys()].map((key) => `${ctx.prefix}${key}`);

  return [
    card(platform, tinyCaps(config.botName), headerRows(ctx, platform)),
    '',
    card(platform, `📂 ${tinyCaps('categories')}`, categoryIndexRows(ctx, platform)),
    '',
    card(platform, null, footerRows(platform)),
    '',
    `${tinyCaps('open a category')} : ${shortcuts.join(' · ')}`,
  ].join('\n');
}

/** One category: its commands with descriptions. */
export function categoryCard(ctx, platform, category) {
  const key = String(category || '').toLowerCase();
  const rows = categoryRows(ctx, platform, key);

  if (!rows.length) {
    return [
      `❌ ${tinyCaps('no category')} "${plain(platform, category)}".`,
      `${tinyCaps('open a category')} : ${ctx.prefix}categories`,
    ].join('\n');
  }

  return [
    card(platform, CATEGORIES[key], rows),
    '',
    `${tinyCaps('home')} : ${ctx.prefix}menu  ·  ${tinyCaps('all')} : ${ctx.prefix}categories`,
  ].join('\n');
}

/** Telegram home menu: photo caption (HTML). */
export function menuHtml(ctx) {
  return menuCard(ctx, 'telegram');
}

/** Telegram category view: only that category's commands. */
export function categoryHtml(ctx, category) {
  return categoryCard(ctx, 'telegram', category);
}

/** WhatsApp menu: plain text with WhatsApp bold, same cards. */
export function menuText(ctx) {
  return menuCard(ctx, 'whatsapp');
}

/** Telegram inline keyboard: one button per category, two per row. */
export function menuKeyboard(ctx) {
  const groups = categoryGroups('telegram', ctx);
  const buttons = [...groups.keys()].map((key) => ({
    text: CATEGORIES[key],
    callback_data: `/${key}`,
  }));

  const rows = [];
  for (let index = 0; index < buttons.length; index += 2) rows.push(buttons.slice(index, index + 2));
  rows.push([{ text: `🏠 ${tinyCaps('home')}`, callback_data: '/menu' }]);
  return { inline_keyboard: rows };
}
