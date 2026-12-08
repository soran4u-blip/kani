import { Router } from 'express';
import { z } from 'zod';
import {
  COMPANION,
  DAILY_QUEST_COPY,
  dailyQuestTitle,
  DailyQuest,
  DailyQuestId,
  MemoryCategory,
  MemoryRecord,
  ValleyStats,
  WeeklyRecap,
  companionNameFor,
  computeVibeDimensions,
  earnedDecorations,
  nextDecoration,
  storyOfDayFor,
} from '@kac/shared';
import { newId, repo } from '../../db/index.js';
import { asyncHandler } from '../../middleware/asyncHandler.js';
import { AuthenticatedRequest, requireAuth } from '../../middleware/auth.js';
import { callModel, hasRealProvider } from '../ai/gateway.js';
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

    // Quests count from the start of the user's own day: the app sends its local
    // midnight as `since`. Accept it only if it is close to the requested day
    // (time zones span about -12h to +14h); otherwise guess from the UTC day.
    const dayStartMs = Date.parse(`${day}T00:00:00.000Z`);
    const sinceParam = typeof req.query.since === 'string' ? Date.parse(req.query.since) : NaN;
    const sinceMs =
      !Number.isNaN(sinceParam) && !Number.isNaN(dayStartMs) && Math.abs(sinceParam - dayStartMs) <= 15 * 60 * 60 * 1000
        ? sinceParam
        : Number.isNaN(dayStartMs)
          ? Date.now() - 24 * 60 * 60 * 1000
          : dayStartMs - 4 * 60 * 60 * 1000;
    const sinceIso = new Date(sinceMs).toISOString();

    const [moment, stats, messagesToday, ritualsToday, allMemories] = await Promise.all([
      dailyMomentFor(user, day, language),
      statsFor(user.id),
      repo().countUserMessagesSince(user.id, sinceIso),
      repo().countEventsSince(user.id, 'ritual_completed', sinceIso),
      repo().listMemories(user.id),
    ]);

    const memoriesToday = allMemories.filter(
      (m) => m.isActive && m.createdAt >= sinceIso && m.sourceMessageId !== 'onboarding_reading',
    ).length;

    const completedMap: Record<DailyQuestId, boolean> = {
      talk: messagesToday > 0,
      ritual: ritualsToday > 0,
      memory: memoriesToday > 0,
    };
    const companionName = companionNameFor(user, language);
    const quests: DailyQuest[] = (['talk', 'ritual', 'memory'] as DailyQuestId[]).map((id) => ({
      id,
      title: dailyQuestTitle(id, language, companionName),
      completed: completedMap[id],
      energyReward: DAILY_QUEST_COPY[id].reward,
    }));

    const story = storyOfDayFor(day, language, companionName, user.storyChapter ?? 0);
    const dimensions = computeVibeDimensions({
      archetype: user.readingArchetype,
      stats,
      memories: allMemories,
      planItems: user.planItems,
    });

    void maybeTidyProfile(user);
    res.json({
      moment,
      stats,
      earned: earnedDecorations(stats),
      next: nextDecoration(stats),
      quests,
      story,
      dimensions,
    });
  }),
);

companionRouter.get(
  '/weekly',
  asyncHandler<AuthenticatedRequest>(async (req, res) => {
    const user = await repo().getUser(req.auth!.userId);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    const langParsed = languageSchema.safeParse(req.query.language);
    const language = langParsed.success ? langParsed.data : user.preferredLanguage;

    const now = new Date();
    const start = new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000);
    const weekStart = start.toISOString().slice(0, 10);
    const weekEnd = now.toISOString().slice(0, 10);
    const sinceIso = start.toISOString();

    const [moments, journals, memories, messagesSent, ritualsCompleted] = await Promise.all([
      repo().listDailyMomentsSince(user.id, weekStart),
      repo().listJournalEntries(user.id, 100),
      repo().listMemories(user.id),
      repo().countUserMessagesSince(user.id, sinceIso),
      repo().countEventsSince(user.id, 'ritual_completed', sinceIso),
    ]);

    const weeklyJournals = journals.filter((j) => j.createdAt >= sinceIso);
    const activeMemories = memories.filter((m) => m.isActive);
    const weeklyMemories = activeMemories.filter((m) => m.createdAt >= sinceIso);

    const categoryMap = new Map<MemoryCategory, number>();
    for (const m of activeMemories) {
      categoryMap.set(m.category, (categoryMap.get(m.category) ?? 0) + 1);
    }
    const topCategories = Array.from(categoryMap.entries())
      .map(([category, count]) => ({ category, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 3);

    const goalsCount = activeMemories.filter((m) => m.category === 'goal').length;
    const visitDays = Math.max(1, moments.length);
    const name = companionNameFor(user, language);

    let reflection =
      language === 'ckb'
        ? `ئەم هەفتەیە ${visitDays} ڕۆژ سەردانی دۆڵەکەت کرد و ${weeklyMemories.length} یادەوەری نوێ چێنران. بەردەوام بە بە هەنگاوی ئارام.`
        : `This week you spent ${visitDays} day(s) in the valley and planted ${weeklyMemories.length} new memories. Keep moving at your own calm pace.`;

    if (hasRealProvider() && (weeklyMemories.length > 0 || weeklyJournals.length > 0)) {
      try {
        const sample = [
          ...weeklyMemories.slice(0, 5).map((m) => `- ${m.content}`),
          ...weeklyJournals.slice(0, 2).map((j) => `- Journal: ${j.content}`),
        ].join('\n');
        const generated = await callModel({
          system: [
            `You are ${name}, a gentle Zagros mountain spirit companion writing a 2-sentence weekly reflection for ${user.displayName}.`,
            'Be warm, personal, and encouraging without quoting private text verbatim.',
            language === 'ckb'
              ? 'Write naturally in Central Kurdish (Sorani, Arabic script).'
              : 'Write naturally in English.',
          ].join('\n'),
          messages: [
            {
              role: 'user',
              content: `Weekly stats: ${visitDays} visit days, ${weeklyMemories.length} new memories, ${weeklyJournals.length} journal notes, ${ritualsCompleted} rituals.\nHighlights:\n${sample}`,
            },
          ],
        });
        if (generated.trim()) reflection = generated.trim();
      } catch {
        // Keep clean fallback reflection
      }
    }

    const recap: WeeklyRecap = {
      weekStart,
      weekEnd,
      visitDays,
      journalEntries: weeklyJournals.length,
      memoriesAdded: weeklyMemories.length,
      goalsCount,
      messagesSent,
      ritualsCompleted,
      topCategories,
      reflection,
    };
    res.json({ recap });
  }),
);

const ritualSchema = z.object({
  ritual: z.enum(['breathe', 'proverb', 'goal']),
  note: z.string().trim().max(300).optional(),
  language: languageSchema.default('ckb'),
});

companionRouter.post(
  '/ritual',
  asyncHandler<AuthenticatedRequest>(async (req, res) => {
    const parsed = ritualSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid ritual payload' });
      return;
    }

    const user = await repo().getUser(req.auth!.userId);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const { ritual, note } = parsed.data;
    await repo().logEvent({
      userId: user.id,
      eventName: 'ritual_completed',
      metadata: { ritual, hasNote: Boolean(note) },
    });

    let memory: MemoryRecord | undefined;
    if (note && !user.memoryPaused && (ritual === 'goal' || ritual === 'proverb')) {
      const now = new Date().toISOString();
      memory = {
        id: newId('mem'),
        userId: user.id,
        characterId: COMPANION.id,
        category: ritual === 'goal' ? 'goal' : 'note',
        content: note,
        sourceMessageId: `ritual_${ritual}`,
        isActive: true,
        createdAt: now,
        updatedAt: now,
      };
      await repo().createMemories([memory]);
    }

    res.status(201).json({ ok: true, ...(memory ? { memory } : {}) });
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

const storyReplySchema = z.object({
  day: daySchema.optional(),
  language: languageSchema.default('ckb'),
});

/** Unlocks the next Zagros story chapter (up to 1 chapter per local day) when discussed. */
companionRouter.post(
  '/story-reply',
  asyncHandler<AuthenticatedRequest>(async (req, res) => {
    const parsed = storyReplySchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid story reply payload' });
      return;
    }

    const user = await repo().getUser(req.auth!.userId);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const day = parsed.data.day ?? new Date().toISOString().slice(0, 10);
    const language = parsed.data.language;
    const currentChapter = user.storyChapter ?? 0;
    const shouldAdvance = user.storyLastDay !== day;
    const nextChapter = shouldAdvance ? currentChapter + 1 : currentChapter;

    const updatedUser = shouldAdvance
      ? ((await repo().updateUser(user.id, {
          storyChapter: nextChapter,
          storyLastDay: day,
        })) ?? user)
      : user;

    if (shouldAdvance) {
      await repo().logEvent({
        userId: user.id,
        eventName: 'story_discussed',
        metadata: { chapter: nextChapter, day },
      });
    }

    const companionName = companionNameFor(updatedUser, language);
    const story = storyOfDayFor(day, language, companionName, updatedUser.storyChapter ?? nextChapter);
    res.json({ user: updatedUser, story, advanced: shouldAdvance });
  }),
);
