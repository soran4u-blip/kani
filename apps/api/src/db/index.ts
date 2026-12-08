import { PrismaClient } from '@prisma/client';
import { MVP_CHARACTERS } from '@kac/shared';
import { config } from '../config.js';
import { seedCharacters } from './characterSeed.js';
import { MemoryRepository } from './memoryRepository.js';
import { PrismaRepository } from './prismaRepository.js';
import type { Repository } from './repository.js';

export { newId } from './ids.js';
export type { AnalyticsItem, Repository } from './repository.js';

let current: Repository = new MemoryRepository();

/** The active storage. Call initRepository() once at startup first. */
export function repo(): Repository {
  return current;
}

/**
 * Connects to PostgreSQL when DATABASE_URL is set. Outside production, a missing
 * or failed database falls back to in-memory storage so local development keeps
 * working. In production that would silently lose every user's data on restart,
 * so it stops instead, unless ALLOW_MEMORY_STORAGE=true.
 */
export async function initRepository(): Promise<Repository> {
  const useMemory = (reason: string): Repository => {
    if (config.nodeEnv === 'production' && !config.allowMemoryStorage) {
      throw new Error(
        `[DB] Cannot use PostgreSQL in production: ${reason}\n` +
          '     Fix DATABASE_URL, or set ALLOW_MEMORY_STORAGE=true for a demo where losing data is fine.',
      );
    }
    console.warn(`[DB] ${reason}\n     Using in-memory storage: data is lost on restart.`);
    return current;
  };

  if (!config.databaseUrl) return useMemory('DATABASE_URL is empty.');

  let prisma: PrismaClient | null = null;
  try {
    prisma = new PrismaClient();
    await prisma.$connect();
    // Also verifies the tables exist (i.e. migrations have been applied).
    await seedCharacters(prisma, MVP_CHARACTERS);
    current = new PrismaRepository(prisma);
    console.log('[DB] Connected to PostgreSQL.');
  } catch (err) {
    if (prisma) await prisma.$disconnect().catch(() => undefined);
    const reason = err instanceof Error ? err.message.split('\n').filter(Boolean).pop() : String(err);
    return useMemory(`Could not use PostgreSQL (${reason}). Is it running, and has "npm run db:migrate" been run?`);
  }
  return current;
}
