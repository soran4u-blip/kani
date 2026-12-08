import { z } from 'zod';
import type { ChatMessage, MemoryCategory, MemoryRecord, SupportedLanguage } from '@kac/shared';
import { config } from '../../config.js';
import { callModel, hasRealProvider, ProviderError } from '../ai/gateway.js';

export interface ExtractedMemory {
  category: MemoryCategory;
  content: string;
}

export interface ExtractionInput {
  userMessage: string;
  /** The last few messages before userMessage, oldest first. */
  recentHistory: ChatMessage[];
  /** Everything already in the user's notebook, so nothing is saved twice. */
  existing: MemoryRecord[];
  language: SupportedLanguage;
  userName: string;
  characterName: string;
}

const MAX_NEW_MEMORIES = 3;

const CATEGORIES = ['preference', 'life_event', 'goal', 'pattern', 'note'] as const;

const responseSchema = z.object({
  memories: z
    .array(
      z.object({
        category: z.string(),
        content: z.string().trim().min(2).max(300),
      }),
    )
    .default([]),
});

function buildSystemPrompt(input: ExtractionInput): string {
  const languageRule =
    input.language === 'ckb'
      ? 'Write every memory in natural Central Kurdish (Sorani, Arabic script), with third-person verbs: "لە هەولێر وەک ئەندازیار کار دەکات." not "کار دەکەم".'
      : 'Write every memory in English.';

  return [
    `You keep the "memory notebook" for ${input.characterName}, an AI companion. The user can read, edit and delete every entry.`,
    "Decide whether the user's LATEST message reveals a lasting fact about the user that is worth remembering in future conversations.",
    '',
    'Save only things the user clearly stated about themselves:',
    '- preference: likes, dislikes, tastes',
    '- life_event: job, studies, family, moving, important events',
    '- goal: plans or goals they are working toward',
    '- pattern: habits or things that keep recurring',
    '- note: other useful personal facts, such as names of people or pets who matter to them',
    '',
    'Never save:',
    '- greetings, small talk, questions to the companion, or a passing mood',
    '- anything already in the notebook, even if worded differently',
    '- anything the companion said (its lines are context only), facts about the companion, or guesses about the user',
    '- sensitive details (health, medication, sexuality, religion, politics, exact address, money or account details, passwords), unless the user explicitly asks you to remember them',
    '',
    `Write each memory as one short sentence of at most 15 words that starts with the fact itself, e.g. "Works as an engineer in Erbil." rather than "The user works...". ${languageRule}`,
    `Return ONLY JSON, with no other text: {"memories":[{"category":"preference","content":"..."}]}. At most ${MAX_NEW_MEMORIES} items. If nothing qualifies, return {"memories":[]}.`,
  ].join('\n');
}

function buildUserPrompt(input: ExtractionInput): string {
  const notebook =
    input.existing.length > 0
      ? input.existing.map((m) => `- ${m.content}`).join('\n')
      : '(empty)';
  const context = input.recentHistory
    .filter((m) => m.role !== 'system')
    .map((m) => `${m.role === 'user' ? input.userName : input.characterName}: ${m.content}`)
    .join('\n');

  return [
    `Notebook so far:\n${notebook}`,
    context ? `Recent conversation:\n${context}` : '',
    `LATEST message from ${input.userName}:\n${input.userMessage}`,
  ]
    .filter(Boolean)
    .join('\n\n');
}

/** Lowercase, strip punctuation, spacing and Arabic-script joiners so near-duplicates compare equal. */
function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[‌‍ً-ٟـ]/g, '')
    .replace(/[\p{P}\p{S}\s]+/gu, '');
}

function isDuplicate(candidate: string, seen: string[]): boolean {
  const n = normalize(candidate);
  if (!n) return true;
  return seen.some((s) => s === n || (s.length > 8 && n.includes(s)) || (n.length > 8 && s.includes(n)));
}

/** Pulls the JSON object out of a model reply, tolerating code fences or extra text around it. */
export function parseExtraction(raw: string): ExtractedMemory[] {
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}');
  if (start === -1 || end <= start) return [];
  let json: unknown;
  try {
    json = JSON.parse(raw.slice(start, end + 1));
  } catch {
    return [];
  }
  const parsed = responseSchema.safeParse(json);
  if (!parsed.success) return [];
  return parsed.data.memories.map((m) => ({
    category: (CATEGORIES as readonly string[]).includes(m.category)
      ? (m.category as MemoryCategory)
      : 'note',
    content: m.content,
  }));
}

function finalize(candidates: ExtractedMemory[], existing: MemoryRecord[]): ExtractedMemory[] {
  const seen = existing.map((m) => normalize(m.content));
  const result: ExtractedMemory[] = [];
  for (const c of candidates) {
    if (result.length >= MAX_NEW_MEMORIES) break;
    if (isDuplicate(c.content, seen)) continue;
    seen.push(normalize(c.content));
    result.push(c);
  }
  return result;
}

/** Keyword rules used when no AI provider is configured, so the notebook still works offline. */
function mockExtract(input: ExtractionInput): ExtractedMemory[] {
  const text = input.userMessage;
  const lower = text.toLowerCase();
  const ckb = input.language === 'ckb';
  const quote = text.length > 60 ? `${text.slice(0, 60)}…` : text;

  if (lower.includes('چای') || /\btea\b/.test(lower)) {
    return [{ category: 'preference', content: ckb ? 'حەزی لە چایە.' : 'Enjoys drinking tea.' }];
  }
  if (/\b(i (really )?(like|love|enjoy))\b/.test(lower) || text.includes('حەزم لە')) {
    return [{ category: 'preference', content: ckb ? `گوتی: «${quote}»` : `Said: "${quote}"` }];
  }
  if (/\b(work|job|study|university|school)\b/.test(lower) || /کار|خوێندن|زانکۆ/.test(text)) {
    return [
      {
        category: 'life_event',
        content: ckb ? `باسی کار یان خوێندنی کرد: «${quote}»` : `Talked about work or study: "${quote}"`,
      },
    ];
  }
  return [];
}

/**
 * Picks out lasting facts about the user from their latest message.
 * Never throws: on any failure it logs and returns no memories, so chat keeps working.
 */
export async function extractMemories(input: ExtractionInput): Promise<ExtractedMemory[]> {
  try {
    const candidates = hasRealProvider()
      ? parseExtraction(
          await callModel({
            system: buildSystemPrompt(input),
            messages: [{ role: 'user', content: buildUserPrompt(input) }],
            model: config.ai.memoryModel,
            maxTokens: 300,
            temperature: 0,
          }),
        )
      : mockExtract(input);
    return finalize(candidates, input.existing);
  } catch (err) {
    const detail = err instanceof ProviderError ? `${err.status} ${err.detail.slice(0, 200)}` : String(err);
    console.warn(`[memory] Extraction skipped: ${detail}`);
    return [];
  }
}
