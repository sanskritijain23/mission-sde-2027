import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';

import { env } from './config/env.js';
import { httpLogStream } from './utils/logger.js';
import { globalRateLimiter } from './middleware/rateLimiter.middleware.js';
import { notFound } from './middleware/notFound.middleware.js';
import { errorHandler } from './middleware/errorHandler.middleware.js';
import { apiRouter } from './routes/index.js';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);

  // --- Security & parsing ---
  app.use(helmet());
  app.use(
    cors({
      origin: env.CORS_ORIGIN,
      credentials: true, // required so the refresh-token cookie can be sent/received
    })
  );
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());

  // --- Logging ---
  app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev', { stream: httpLogStream }));

  // --- Rate limiting (global; auth routes apply a stricter one on top) ---
  app.use(globalRateLimiter);

  // --- Health check (unversioned — infra/monitoring should not need to
  // track API version bumps just to check liveness) ---
  app.get('/health', (req, res) => {
    res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // --- Versioned API ---
  app.use('/api', apiRouter);

  // --- 404 + centralized error handling (order matters: these must be last) ---
  app.use(notFound);
  app.use(errorHandler);

  return app;
}
