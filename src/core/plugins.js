import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { logger } from './logger.js';

const PLUGINS_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'plugins');

class PluginLoader {
  constructor() {
    this.plugins = [];
  }

  async load() {
    let files = [];
    try {
      files = await fs.readdir(PLUGINS_DIR);
    } catch {
      logger.warn('No plugins directory, skipping.', 'PLUGINS');
      return this.plugins;
    }

    for (const file of files.filter((name) => name.endsWith('.js'))) {
      try {
        const module = await import(`file://${path.join(PLUGINS_DIR, file)}`);
        const plugin = module.default;
        if (!plugin || typeof plugin.onMessage !== 'function') {
          logger.warn(`${file} has no default export with onMessage(), skipped.`, 'PLUGINS');
          continue;
        }
        this.plugins.push({ name: plugin.name || file.replace(/\.js$/, ''), ...plugin });
        logger.success(`Plugin loaded: ${plugin.name || file}`, 'PLUGINS');
      } catch (error) {
        logger.error(`Plugin failed to load: ${file}`, error, 'PLUGINS');
      }
    }

    return this.plugins;
  }

  /** Runs every plugin hook; a failing plugin never breaks message handling. */
  async run(ctx) {
    for (const plugin of this.plugins) {
      if (typeof plugin.onMessage !== 'function') continue;
      try {
        await plugin.onMessage(ctx);
      } catch (error) {
        logger.error(`Plugin errored: ${plugin.name}`, error, 'PLUGINS');
      }
    }
  }
}

export const plugins = new PluginLoader();
export default plugins;
