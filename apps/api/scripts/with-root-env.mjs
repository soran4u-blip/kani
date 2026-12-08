// Runs a command with the monorepo's root .env loaded (Prisma only looks in apps/api).
// Usage: node scripts/with-root-env.mjs prisma migrate dev
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const here = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(here, '../../../.env') });
dotenv.config({ path: path.resolve(here, '../.env') });

const [command, ...args] = process.argv.slice(2);
if (!command) {
  console.error('Usage: node scripts/with-root-env.mjs <command> [...args]');
  process.exit(1);
}

const result = spawnSync(command, args, { stdio: 'inherit', shell: true });
process.exit(result.status ?? 1);
