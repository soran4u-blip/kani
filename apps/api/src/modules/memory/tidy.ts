import { READING_ARCHETYPES, UserProfile, isReadingArchetype } from '@kac/shared';
import { repo } from '../../db/index.js';
import { callModel, hasRealProvider, ProviderError } from '../ai/gateway.js';
import { config } from '../../config.js';

/** At most one tidy per user in this window. */
const TIDY_EVERY_MS = 20 * 60 * 60 * 1000;
const MIN_MEMORIES = 5;

const running = new Set<string>();

/**
 * The daily memory tidy: reads every active memory and writes a short profile of
 * the user, which goes into the companion's instructions. It keeps what matters
 * from older memories that recall would not pick for a given message.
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
    const notebook = memories.map((m) => `- [${m.category}] ${m.content}`).join('\n');
    const summary = await callModel({
      system: [
        "You maintain an AI companion's long-term understanding of one user.",
        'From the notebook entries below (newest first), write a profile of at most 90 words in English, in plain sentences:',
        'who they are, what matters to them, ongoing goals and situations, what they like, and how they like to be supported.',
        'Prefer newer entries when they conflict with older ones. Leave out anything sensitive (health, religion, politics, money, exact address).',
        'Return only the profile text.',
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
      maxTokens: 250,
      temperature: 0.2,
    });
    if (summary.trim()) await repo().setProfileSummary(user.id, summary.trim().slice(0, 1200));
  } catch (err) {
    const detail = err instanceof ProviderError ? `${err.status}` : String(err);
    console.warn(`[memory] Profile tidy skipped: ${detail}`);
  } finally {
    running.delete(user.id);
  }
}
