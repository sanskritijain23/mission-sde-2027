import winston from 'winston';

/**
 * NOTE: this file intentionally does not import from config/env.js.
 * config/database.js and other modules need to log during/around env
 * validation, so the logger has to be safe to use before env.js has
 * necessarily finished running. It reads LOG_LEVEL directly off
 * process.env with a safe fallback instead.
 */
const level = process.env.LOG_LEVEL || 'info';
const isProd = process.env.NODE_ENV === 'production';

export const logger = winston.createLogger({
  level,
  format: isProd
    ? winston.format.combine(winston.format.timestamp(), winston.format.json())
    : winston.format.combine(
        winston.format.colorize(),
        winston.format.timestamp({ format: 'HH:mm:ss' }),
        winston.format.printf(({ level, message, timestamp, ...meta }) => {
          const extra = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
          return `${timestamp} [${level}] ${message}${extra}`;
        })
      ),
  transports: [new winston.transports.Console()],
});

/**
 * A Morgan-compatible stream so HTTP request logging (see
 * middleware/requestLogger via morgan in app.js) flows through the same
 * winston transport/format as everything else, instead of writing
 * straight to stdout with its own format.
 */
export const httpLogStream = {
  write: (message) => logger.http(message.trim()),
};
