const paint = (code, text) => `\u001b[${code}m${text}\u001b[0m`;

const TAG = {
  info: paint(34, 'INFO'),
  success: paint(32, 'OK'),
  warn: paint(33, 'WARN'),
  error: paint(31, 'ERROR'),
  system: paint(35, 'SYSTEM'),
  whatsapp: paint(36, 'WHATSAPP'),
  telegram: paint(94, 'TELEGRAM'),
};

const stamp = () => paint(90, `[${new Date().toISOString().replace('T', ' ').slice(0, 19)}]`);

function write(tag, message, context, error) {
  const scope = context ? paint(90, `[${context}]`) : '';
  const detail = error ? ` | ${error?.message || error}` : '';
  const stream = tag === 'error' ? console.error : console.log;
  stream(`${stamp()} ${TAG[tag]} ${scope} ${message}${detail}`);
}

export const logger = {
  info: (message, context = '') => write('info', message, context),
  success: (message, context = '') => write('success', message, context),
  warn: (message, context = '') => write('warn', message, context),
  error: (message, error = null, context = '') => write('error', message, context, error),
  system: (message, context = '') => write('system', message, context),
  whatsapp: (message, context = '') => write('whatsapp', message, context),
  telegram: (message, context = '') => write('telegram', message, context),
};

export default logger;
