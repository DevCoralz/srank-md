import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from '../config/index.js';
import { logger } from '../core/logger.js';
import { store } from '../core/store.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const PLATFORMS = ['whatsapp', 'telegram'];

class Dispatcher {
  constructor() {
    /** @type {Record<'whatsapp'|'telegram', Map<string, object>>} */
    this.commands = { whatsapp: new Map(), telegram: new Map() };
    /** @type {Map<string, number[]>} */
    this.hits = new Map();
    this.loaded = false;
  }

  async load() {
    if (this.loaded) return this.registry();
    this.loaded = true;

    for (const platform of PLATFORMS) {
      const dir = path.join(ROOT, 'commands', platform);
      let files = [];
      try {
        files = await fs.readdir(dir);
      } catch {
        logger.warn(`No commands directory for ${platform}.`, 'COMMANDS');
        continue;
      }

      for (const file of files.filter((name) => name.endsWith('.js')).sort()) {
        try {
          const module = await import(`file://${path.join(dir, file)}`);
          const command = module.default;
          if (!command || typeof command.execute !== 'function') {
            logger.warn(`${file} has no default export with execute(), skipped.`, 'COMMANDS');
            continue;
          }
          this.register(platform, { name: file.replace(/\.js$/, ''), ...command });
        } catch (error) {
          logger.error(`Command failed to load: ${platform}/${file}`, error, 'COMMANDS');
        }
      }
    }

    const registry = this.registry();
    logger.success(
      `Commands ready: ${registry.whatsapp.length} WhatsApp, ${registry.telegram.length} Telegram.`,
      'COMMANDS',
    );
    return registry;
  }

  register(platform, command) {
    if (!this.commands[platform]) throw new Error(`Unknown platform: ${platform}`);
    const entry = {
      category: 'general',
      description: '',
      usage: '',
      ownerOnly: false,
      ...command,
      platform,
      aliases: Array.isArray(command.aliases) ? command.aliases : [],
    };
    this.commands[platform].set(entry.name.toLowerCase(), entry);
    for (const alias of entry.aliases) {
      const key = String(alias).toLowerCase();
      if (!this.commands[platform].has(key)) this.commands[platform].set(key, entry);
    }
  }

  resolve(platform, name) {
    return this.commands[platform]?.get(String(name || '').toLowerCase()) || null;
  }

  /** Unique command objects for a platform, sorted by category then name. */
  all(platform) {
    const seen = new Set();
    const list = [];
    for (const command of this.commands[platform].values()) {
      if (seen.has(command)) continue;
      seen.add(command);
      list.push(command);
    }
    return list.sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name));
  }

  registry() {
    return Object.fromEntries(PLATFORMS.map((platform) => [platform, this.all(platform)]));
  }

  isRateLimited(key) {
    const now = Date.now();
    const window = (this.hits.get(key) || []).filter((time) => now - time < config.limits.rateWindowMs);
    window.push(now);
    this.hits.set(key, window);
    return window.length > config.limits.rateMax;
  }

  /**
   * @returns {Promise<'ok'|'not_found'|'forbidden'|'rate_limited'|'failed'>}
   */
  async execute(platform, ctx) {
    const command = this.resolve(platform, ctx.command);
    if (!command) return 'not_found';

    if (command.ownerOnly && !ctx.isOwner) {
      await ctx.reply('🔒 That command is owner-only.');
      return 'forbidden';
    }

    if (command.groupOnly && !ctx.isGroup) {
      await ctx.reply('👥 That command only works in a group.');
      return 'forbidden';
    }

    if (this.isRateLimited(`${platform}:${ctx.userId}`)) {
      await ctx.reply('⏳ Slow down a little — too many commands in a row.');
      return 'rate_limited';
    }

    try {
      await command.execute(ctx);
      store.bumpCommand(true);
      return 'ok';
    } catch (error) {
      store.bumpCommand(false);
      logger.error(`Command "${command.name}" failed (${platform})`, error);
      try {
        await ctx.reply('⚠️ That command hit an error. Details are in the console log.');
      } catch {
        /* reply is best-effort */
      }
      return 'failed';
    }
  }
}

export const dispatcher = new Dispatcher();
export default dispatcher;
