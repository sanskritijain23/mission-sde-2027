import { PrismaClient } from '@prisma/client';
import { isDevelopment } from './env.js';
import { logger } from '../utils/logger.js';

/**
 * Single shared Prisma client for the whole process.
 *
 * Every repository imports `prisma` from here rather than constructing its
 * own `new PrismaClient()` — Prisma clients manage a connection pool
 * internally, and creating more than one per process is a common source of
 * exhausted-connections bugs.
 */
export const prisma = new PrismaClient({
  log: isDevelopment ? ['query', 'warn', 'error'] : ['warn', 'error'],
});

export async function connectDatabase() {
  await prisma.$connect();
  logger.info('Database connected');
}

export async function disconnectDatabase() {
  await prisma.$disconnect();
  logger.info('Database disconnected');
}
