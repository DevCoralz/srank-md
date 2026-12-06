import 'dotenv/config';
import { config } from './src/config/index.js';
import { logger } from './src/core/logger.js';
import { store } from './src/core/store.js';
import { dispatcher } from './src/handlers/dispatcher.js';
import { plugins } from './src/core/plugins.js';
import { sessionManager } from './src/core/sessionManager.js';
import { startTelegramBot } from './src/core/telegram.js';

let telegramBot = null;
let shuttingDown = false;

process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled promise rejection', reason);
});

process.on('uncaughtException', (error) => {
  logger.error('Uncaught exception', error);
});

function banner() {
  const width = 48;
  const lines = ['', 'S R A N K   M D', `personal bot · v${config.version}`, ''];
  const box = lines.map((line) => {
    const padding = width - line.length;
    const left = Math.floor(padding / 2);
    return `║${' '.repeat(left)}${line}${' '.repeat(padding - left)}║`;
  });
  console.log(`\n╔${'═'.repeat(width)}╗\n${box.join('\n')}\n╚${'═'.repeat(width)}╝\n`);
}

async function main() {
  banner();

  await store.init();
  await dispatcher.load();
  await plugins.load();

  telegramBot = startTelegramBot();
  await sessionManager.restore();

  if (!telegramBot && sessionManager.list().length === 0) {
    logger.error(
      'Nothing to run: TELEGRAM_BOT_TOKEN is empty and no WhatsApp session is linked. Set the token and restart.',
      null,
      'CORE',
    );
    process.exit(1);
  }

  logger.success('SRank MD is running.', 'CORE');
}

async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.warn(`Received ${signal}, shutting down...`, 'CORE');

  try {
    if (telegramBot?.stopPolling) await telegramBot.stopPolling({ cancel: true });
  } catch {
    /* ignore */
  }

  await sessionManager.shutdown();
  await store.close();
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

main().catch((error) => {
  logger.error('Fatal error during startup', error, 'CORE');
  process.exit(1);
});
