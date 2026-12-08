import { z } from 'zod';
import { READING_ARCHETYPES, UserProfile, isReadingArchetype } from '@kac/shared';
import { repo } from '../../db/index.js';
import { callModel, hasRealProvider, ProviderError } from '../ai/gateway.js';
import { config } from '../../config.js';

/** At most one tidy per user in this window. */
const TIDY_EVERY_MS = 20 * 60 * 60 * 1000;
const MIN_MEMORIES = 5;

const running = new Set<string>();

const tidySchema = z.object({
  summary: z.string().trim().min(10).max(1200),
  retireIds: z.array(z.string().min(1)).max(4).optional(),
});

function parseTidyResponse(raw: string): { summary: string; retireIds: string[] } {
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}');
  if (start !== -1 && end > start) {
    try {
      const parsed = tidySchema.safeParse(JSON.parse(raw.slice(start, end + 1)));
      if (parsed.success) {
        return {
          summary: parsed.data.summary,
          retireIds: parsed.data.retireIds ?? [],
        };
      }
    } catch {
      // fall through to plain summary text
    }
  }
  return { summary: raw.trim().slice(0, 1200), retireIds: [] };
}

/**
 * The daily memory tidy: reads every active memory, writes a compressed profile
 * of the user, and retires clear duplicates or outdated contradictions (e.g. a
 * newer job/goal replacing an older one).
 *
 * Runs at most once a day per user, started in the background when they open
 * the valley. Never throws.
 */
export async function maybeTidyProfile(user: UserProfile): Promise<void> {
  if (!hasRealProvider() || running.has(user.id)) return;
  running.add(user.id);
  try {
    const current = await repo().getProfileSummary(user.id);
    if (current && Date.now() - Date.parse(current.updatedAt) < TIDY_EVERY_MS) return;
    const memories = (await repo().listMemories(user.id)).filter((m) => m.isActive);
    if (memories.length < MIN_MEMORIES) return;

    const reading = isReadingArchetype(user.readingArchetype)
      ? READING_ARCHETYPES[user.readingArchetype].name.en
      : 'unknown';
    const notebook = memories
      .map((m) => `- (${m.id}) [${m.category}] ${m.content}`)
      .join('\n');
    const raw = await callModel({
      system: [
        "You maintain an AI companion's long-term understanding of one user.",
        'From the notebook entries below (newest first), return JSON with:',
        '1. "summary": at most 90 words in English, in plain sentences: who they are, what matters to them, ongoing goals and situations, what they like, and how they like to be supported.',
        '2. "retireIds": an array of up to 4 exact entry IDs that are clearly redundant duplicates or directly contradicted/superseded by a newer entry.',
        'Prefer newer entries when they conflict with older ones. Leave out sensitive details.',
        'Return ONLY JSON: {"summary":"...","retireIds":["..."]}',
      ].join('\n'),
      messages: [
        {
          role: 'user',
          content: [
            `Name: ${user.displayName}`,
            `What they asked of the companion: ${reading}`,
            `Notebook:\n${notebook}`,
            current ? `Previous profile:\n${current.summary}` : '',
          ]
            .filter(Boolean)
            .join('\n\n'),
        },
      ],
      model: config.ai.memoryModel,
      maxTokens: 320,
      temperature: 0.2,
    });

    const { summary, retireIds } = parseTidyResponse(raw);
    if (summary) {
      await repo().setProfileSummary(user.id, summary);
    }

    const validIds = new Set(
      memories
        .filter((m) => m.sourceMessageId !== 'onboarding_reading')
        .map((m) => m.id),
    );
    const toRetire = retireIds.filter((id) => validIds.has(id)).slice(0, 4);
    if (toRetire.length > 0) {
      await Promise.all(
        toRetire.map((id) => repo().updateMemory(id, { isActive: false }).catch(() => null)),
      );
    }
  } catch (err) {
    const detail = err instanceof ProviderError ? `${err.status}` : String(err);
    console.warn(`[memory] Profile tidy skipped: ${detail}`);
  } finally {
    running.delete(user.id);
  }
}
