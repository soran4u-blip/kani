import { Router } from 'express';
import { z } from 'zod';
import { ValleyStats, earnedDecorations, nextDecoration } from '@kac/shared';
import { repo } from '../../db/index.js';
import { asyncHandler } from '../../middleware/asyncHandler.js';
import { AuthenticatedRequest, requireAuth } from '../../middleware/auth.js';
import { maybeTidyProfile } from '../memory/tidy.js';
import { dailyMomentFor } from './daily.js';
import { writeJournalEntry } from './journal.js';

export const companionRouter = Router();

companionRouter.use(requireAuth);

const languageSchema = z.enum(['ckb', 'en']);

/** The user's local date; the server's date is used when it is missing or odd. */
const daySchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((d) => !Number.isNaN(Date.parse(d)));

async function statsFor(userId: string): Promise<ValleyStats> {
  const [journalEntries, visitDays, memories] = await Promise.all([
    repo().countJournalEntries(userId),
    repo().countDailyMoments(userId),
    repo().listMemories(userId),
  ]);
  const active = memories.filter((m) => m.isActive);
  return {
    journalEntries,
    visitDays,
    goals: active.filter((m) => m.category === 'goal').length,
    memories: active.length,
  };
}

/**
 * What the valley needs when it opens: today's line and activity, and the
 * decorations earned so far. Opening counts as a visit for the day, and starts
 * the daily memory tidy in the background.
 */
companionRouter.get(
  '/today',
  asyncHandler<AuthenticatedRequest>(async (req, res) => {
    const user = await repo().getUser(req.auth!.userId);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    const dayParsed = daySchema.safeParse(req.query.day);
    const day = dayParsed.success ? dayParsed.data : new Date().toISOString().slice(0, 10);
    const langParsed = languageSchema.safeParse(req.query.language);
    const language = langParsed.success ? langParsed.data : user.preferredLanguage;

    const moment = await dailyMomentFor(user, day, language);
    const stats = await statsFor(user.id);
    void maybeTidyProfile(user);
    res.json({
      moment,
      stats,
      earned: earnedDecorations(stats),
      next: nextDecoration(stats),
    });
  }),
);

companionRouter.get(
  '/journal',
  asyncHandler<AuthenticatedRequest>(async (req, res) => {
    res.json({ entries: await repo().listJournalEntries(req.auth!.userId, 100) });
  }),
);

const journalSchema = z.object({
  conversationId: z.string().min(1),
  language: languageSchema.default('ckb'),
});

/** Writes a journal entry about the conversation so far. */
companionRouter.post(
  '/journal',
  asyncHandler<AuthenticatedRequest>(async (req, res) => {
    const parsed = journalSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid journal payload' });
      return;
    }
    const [user, conversation] = await Promise.all([
      repo().getUser(req.auth!.userId),
      repo().getConversation(parsed.data.conversationId),
    ]);
    if (!user || !conversation || conversation.userId !== user.id) {
      res.status(404).json({ error: 'Conversation not found' });
      return;
    }
    const entry = await writeJournalEntry({
      user,
      conversationId: conversation.id,
      language: parsed.data.language,
    });
    if (!entry) {
      res.status(400).json({ error: 'Nothing to write about yet' });
      return;
    }
    await repo().logEvent({ userId: user.id, eventName: 'journal_written' });
    res.status(201).json({ entry });
  }),
);
