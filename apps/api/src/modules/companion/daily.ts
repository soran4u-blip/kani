import { z } from 'zod';
import {
  DailyMoment,
  MemoryRecord,
  SupportedLanguage,
  UserProfile,
  companionNameFor,
  dailyFallbackFor,
} from '@kac/shared';
import { repo } from '../../db/index.js';
import { callModel, hasRealProvider, ProviderError } from '../ai/gateway.js';
import { config } from '../../config.js';

const responseSchema = z.object({
  line: z.string().trim().min(2).max(160),
  activity: z.string().trim().min(2).max(120),
});

export function parseMoment(raw: string): { line: string; activity: string } | null {
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}');
  if (start === -1 || end <= start) return null;
  try {
    const parsed = responseSchema.safeParse(JSON.parse(raw.slice(start, end + 1)));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

async function generateMoment(
  user: UserProfile,
  memories: MemoryRecord[],
  day: string,
  language: SupportedLanguage,
): Promise<{ line: string; activity: string } | null> {
  if (!hasRealProvider()) return null;
  const name = companionNameFor(user, language);
  const notes = memories
    .filter((m) => m.isActive)
    .slice(0, 8)
    .map((m) => `- ${m.content}`)
    .join('\n');
  const languageRule =
    language === 'ckb'
      ? 'Write both in natural Central Kurdish (Sorani, Arabic script).'
      : 'Write both in English.';
  try {
    const raw = await callModel({
      system: [
        `You are ${name}, a small mountain spirit and AI companion. Write today's two short items for ${user.displayName}'s home screen.`,
        '- line: one warm, original thought for the day, at most 12 words. No quotes from famous people.',
        '- activity: a small reflection topic they could talk about in chat today, at most 10 words, phrased as a topic, not a question.',
        'Gently fit what you know about them when it helps, without repeating private details word for word.',
        languageRule,
        'Return ONLY JSON: {"line":"...","activity":"..."}',
      ].join('\n'),
      messages: [
        {
          role: 'user',
          content: `Date: ${day}\nWhat you know about them:\n${notes || '(nothing yet)'}`,
        },
      ],
      model: config.ai.memoryModel,
      maxTokens: 200,
      temperature: 0.9,
    });
    return parseMoment(raw);
  } catch (err) {
    const detail = err instanceof ProviderError ? `${err.status}` : String(err);
    console.warn(`[daily] Using fallback line: ${detail}`);
    return null;
  }
}

/**
 * Today's line and activity for the user, made once per day and kept. Opening
 * the valley on a day saves it, so the number of saved days counts visit days.
 */
export async function dailyMomentFor(
  user: UserProfile,
  day: string,
  language: SupportedLanguage,
): Promise<DailyMoment> {
  const existing = await repo().getDailyMoment(user.id, day);
  if (existing) return existing;
  const memories = await repo().listMemories(user.id);
  const made =
    (await generateMoment(user, memories, day, language)) ?? dailyFallbackFor(day, language);
  return repo().saveDailyMoment(user.id, { day, line: made.line, activity: made.activity });
}
