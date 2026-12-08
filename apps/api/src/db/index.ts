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
 * Connects to PostgreSQL when DATABASE_URL is set. Outside production, a failed
 * connection falls back to in-memory storage so local development keeps working.
 */
export async function initRepository(): Promise<Repository> {
  if (!config.databaseUrl) {
    console.warn('[DB] DATABASE_URL is empty: using in-memory storage (data is lost on restart).');
    return current;
  }

  const prisma = new PrismaClient();
  try {
    await prisma.$connect();
    // Also verifies the tables exist (i.e. migrations have been applied).
    await seedCharacters(prisma, MVP_CHARACTERS);
    current = new PrismaRepository(prisma);
    console.log('[DB] Connected to PostgreSQL.');
  } catch (err) {
    await prisma.$disconnect().catch(() => undefined);
    const reason = err instanceof Error ? err.message.split('\n').filter(Boolean).pop() : String(err);
    if (config.nodeEnv === 'production') {
      throw new Error(`[DB] Cannot use PostgreSQL: ${reason}`);
    }
    console.warn(
      `[DB] Could not use PostgreSQL (${reason}).\n` +
        '     Is the server running, and have you run "npm run db:migrate"?\n' +
        '     Falling back to in-memory storage: data is lost on restart.',
    );
  }
  return current;
}
