import TelegramBot from 'node-telegram-bot-api';
import { config } from '../config/index.js';
import { logger } from './logger.js';
import { styleText } from '../utils/tinycaps.js';
import { handleTelegramCallback, handleTelegramMessage } from '../handlers/telegramHandler.js';

export function startTelegramBot() {
  if (!config.telegram.token) {
    logger.warn('TELEGRAM_BOT_TOKEN is empty — the control bot is disabled.', 'TELEGRAM');
    return null;
  }

  if (!config.telegram.owners.length && !config.telegram.claimCode) {
    logger.warn(
      'No owner configured. Set TELEGRAM_OWNER_IDS, or TELEGRAM_CLAIM_CODE and send /start <code> once.',
      'TELEGRAM',
    );
  }

  const bot = new TelegramBot(config.telegram.token, {
    polling: { interval: 400, autoStart: true, params: { timeout: 10 } },
  });

  bot.on('message', (msg) => {
    handleTelegramMessage(bot, msg).catch((error) =>
      logger.error('Telegram message handler failed', error, 'TELEGRAM'),
    );
  });

  bot.on('callback_query', (query) => {
    handleTelegramCallback(bot, query).catch((error) =>
      logger.error('Telegram callback handler failed', error, 'TELEGRAM'),
    );
  });

  const originalSend = bot.sendMessage.bind(bot);
  bot.sendMessage = (chatId, text, options) => {
    if (typeof text === 'string') text = styleText(text);
    return originalSend(chatId, text, options);
  };

  bot.on('polling_error', (error) => logger.error('Telegram polling error', error, 'TELEGRAM'));
  bot.on('error', (error) => logger.error('Telegram error', error, 'TELEGRAM'));

  bot
    .getMe()
    .then((me) => logger.success(`Control bot online: @${me.username}`, 'TELEGRAM'))
    .catch((error) => logger.error('Telegram getMe failed — check the token', error, 'TELEGRAM'));

  return bot;
}

export default startTelegramBot;
