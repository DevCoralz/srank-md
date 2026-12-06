import { config } from '../config/index.js';
import { dispatcher } from '../handlers/dispatcher.js';
import { sessionManager } from '../core/sessionManager.js';
import { box, escapeHtml, quote, tinyCaps } from '../utils/tinycaps.js';

export const CATEGORIES = {
  general: '🧭 General',
  media: '🎨 Media',
  downloads: '📥 Downloads',
  admin: '🛡️ Admin',
  ai: '🤖 AI',
  session: '🔗 Sessions',
  owner: '👑 Owner',
  stats: '📊 Stats',
  tools: '🛠️ Tools',
};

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

function activeSessionCount() {
  return sessionManager.list().filter((session) => session.connected).length;
}

function headerLines(ctx, platform) {
  const lines = [`${tinyCaps(config.botName)}  ·  v${config.version}`];
  if (platform === 'whatsapp') {
    lines.push(`${tinyCaps('session')} : ${ctx.sessionId}`);
    lines.push(`${tinyCaps('mode')} : ${tinyCaps(ctx.settings.mode)}`);
    lines.push(`${tinyCaps('prefix')} : ${ctx.prefix}`);
  } else {
    lines.push(`${tinyCaps('sessions')} : ${activeSessionCount()}/${config.maxSessions}`);
    lines.push(`${tinyCaps('owner')} : ${ctx.isOwner ? tinyCaps('you') : tinyCaps(config.ownerName)}`);
  }
  return lines;
}

/** Telegram home menu: photo caption (HTML). */
export function menuHtml(ctx) {
  const groups = categoryGroups('telegram', ctx);
  const inner = [
    ...headerLines(ctx, 'telegram'),
    '',
    tinyCaps('pick a category below'),
  ].join('\n');

  return [
    `🤖 <b>${tinyCaps(config.botName)}</b>`,
    '',
    quote(box(inner)),
    '',
    `<i>${tinyCaps('tap a button, or use')} /menu ${escapeHtml('<category>')}</i>`,
  ].join('\n');
}

/** Telegram category view: only that category's commands. */
export function categoryHtml(ctx, category) {
  const key = String(category || '').toLowerCase();
  const groups = categoryGroups('telegram', ctx);
  const list = groups.get(key);

  if (!list) {
    return `${tinyCaps('no category')} "${escapeHtml(category)}".\n${tinyCaps('try')} /menu`;
  }

  const rows = list.map((cmd) => `/${cmd.name} — ${escapeHtml(cmd.description || '')}`);
  const inner = [tinyCaps(CATEGORIES[key]), '', ...rows].join('\n');

  return [`${CATEGORIES[key]} <b>${tinyCaps('commands')}</b>`, '', quote(box(inner))].join('\n');
}

/** WhatsApp menu: plain text (no HTML), same box style. */
export function menuText(ctx, category = null) {
  const groups = categoryGroups('whatsapp', ctx);
  const key = category ? String(category).toLowerCase() : null;

  if (key) {
    const list = groups.get(key);
    if (!list) return `No category "${category}". Try ${ctx.prefix}menu.`;
    const rows = list.map((cmd) => `${ctx.prefix}${cmd.name} — ${cmd.description || ''}`);
    return [
      `${tinyCaps(config.botName)} · ${tinyCaps(CATEGORIES[key])}`,
      box([...rows].join('\n'), 12, false),
    ].join('\n');
  }

  const sections = [];
  for (const [name, list] of groups) {
    const rows = list.map((cmd) => `${ctx.prefix}${cmd.name}`);
    sections.push(`${tinyCaps(name)}  ·  ${rows.join('  ')}`);
  }

  return [
    box(headerLines(ctx, 'whatsapp').join('\n'), 18, false),
    '',
    ...sections,
    '',
    `${tinyCaps('open a category')} : ${ctx.prefix}menu media`,
  ].join('\n');
}

/** Telegram inline keyboard: one button per category, two per row. */
export function menuKeyboard(ctx) {
  const groups = categoryGroups('telegram', ctx);
  const buttons = [...groups.keys()].map((key) => ({
    text: tinyCaps(CATEGORIES[key]),
    callback_data: `/menu ${key}`,
  }));

  const rows = [];
  for (let index = 0; index < buttons.length; index += 2) rows.push(buttons.slice(index, index + 2));
  rows.push([{ text: `🏠 ${tinyCaps('home')}`, callback_data: '/menu' }]);
  return { inline_keyboard: rows };
}
