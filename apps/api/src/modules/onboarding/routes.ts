import { Router } from 'express';
import { z } from 'zod';
import {
  MemoryRecord,
  READING_ARCHETYPES,
  COMPANION,
  scoreReading,
  validateReadingAnswers,
} from '@kac/shared';
import { newId, repo } from '../../db/index.js';
import { asyncHandler } from '../../middleware/asyncHandler.js';
import { AuthenticatedRequest, requireAuth } from '../../middleware/auth.js';

export const onboardingRouter = Router();

onboardingRouter.use(requireAuth);

/** Marks notebook entries that came from the reading, so redoing it replaces them. */
export const READING_SOURCE = 'onboarding_reading';

const readingSchema = z.object({
  answers: z.record(z.string(), z.string()),
  language: z.enum(['ckb', 'en']).optional(),
});

onboardingRouter.post(
  '/reading',
  asyncHandler<AuthenticatedRequest>(async (req, res) => {
    const parsed = readingSchema.safeParse(req.body);
    const invalid = parsed.success ? validateReadingAnswers(parsed.data.answers) : 'Invalid payload';
    if (!parsed.success || invalid) {
      res.status(400).json({ error: invalid });
      return;
    }

    const user = await repo().getUser(req.auth!.userId);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const language = parsed.data.language ?? user.preferredLanguage;
    const result = scoreReading(parsed.data.answers, language);

    const updated = await repo().updateUser(user.id, {
      readingArchetype: result.archetype,
      selectedCharacterId: COMPANION.id,
    });

    // Replace notebook entries from an earlier attempt at the reading.
    const existing = await repo().listMemories(user.id, COMPANION.id);
    for (const m of existing.filter((m) => m.sourceMessageId === READING_SOURCE)) {
      await repo().deleteMemory(m.id);
    }

    const now = new Date().toISOString();
    const memories: MemoryRecord[] = user.memoryPaused
      ? []
      : result.memories.map((m) => ({
          id: newId('mem'),
          userId: user.id,
          characterId: COMPANION.id,
          category: m.category,
          content: m.content,
          sourceMessageId: READING_SOURCE,
          isActive: true,
          createdAt: now,
          updatedAt: now,
        }));
    await repo().createMemories(memories);

    await repo().logEvent({
      userId: user.id,
      eventName: 'onboarding_reading_completed',
      metadata: { archetype: result.archetype, answers: parsed.data.answers },
    });

    res.json({
      user: updated,
      archetype: READING_ARCHETYPES[result.archetype],
      memories,
    });
  }),
);
