import { PrismaClient } from '@prisma/client';
import { MVP_CHARACTERS } from '@kac/shared';
import { seedCharacters } from '../src/db/characterSeed.js';

const prisma = new PrismaClient();

seedCharacters(prisma, MVP_CHARACTERS)
  .then(() => console.log(`Seeded ${MVP_CHARACTERS.length} character(s).`))
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
