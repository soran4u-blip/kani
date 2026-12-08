import { z } from 'zod';
import type { PlanCategory, PlanItem, SupportedLanguage } from '@kac/shared';
import { config } from '../../config.js';
import { callModel, hasRealProvider, ProviderError } from '../ai/gateway.js';

export interface PlanActionInput {
  userMessage: string;
  existingPlans: PlanItem[];
  language: SupportedLanguage;
  userName: string;
}

export interface PlanExtractionResult {
  next: PlanItem[];
  changed: boolean;
  addedCount: number;
  completedCount: number;
}

const planActionSchema = z.object({
  add: z
    .array(
      z.object({
        category: z.enum(['goal', 'plan', 'list']).default('plan'),
        title: z.string().trim().min(2).max(120),
      }),
    )
    .max(3)
    .default([]),
  completeIds: z.array(z.string()).max(3).default([]),
});

function normalizeTitle(text: string): string {
  return text
    .toLowerCase()
    .replace(/[‌‍ً-ٟـ]/g, '')
    .replace(/[\p{P}\p{S}\s]+/gu, '');
}

function buildSystemPrompt(language: SupportedLanguage): string {
  const langRule =
    language === 'ckb'
      ? 'Write new item titles concisely in Central Kurdish (Sorani, Arabic script) unless the user clearly wrote them in English.'
      : 'Write new item titles concisely in English.';

  return [
    'You manage a companion app checklist with 3 categories: "goal" (longer-term aims), "plan" (today/tomorrow tasks or reminders), and "list" (shopping/packing/ideas).',
    'Inspect the user message for clear requests or intentions to add a goal/task/reminder/list item, or statements that they finished/completed/bought an existing open item.',
    'Do NOT invent tasks from casual small talk or questions about the companion.',
    langRule,
    'Return ONLY JSON: {"add":[{"category":"plan","title":"..."}],"completeIds":["existing_id"]}. If nothing applies, return {"add":[],"completeIds":[]}.',
  ].join('\n');
}

function buildUserPrompt(input: PlanActionInput): string {
  const openItems = input.existingPlans
    .filter((p) => !p.done)
    .slice(0, 20)
    .map((p) => `- [${p.id}] (${p.category}) ${p.title}`)
    .join('\n');

  return [
    openItems ? `Open checklist items:\n${openItems}` : 'Open checklist items: (none)',
    `Latest message from ${input.userName}: ${input.userMessage}`,
  ].join('\n\n');
}

export function parsePlanActions(raw: string): z.infer<typeof planActionSchema> {
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}');
  if (start === -1 || end <= start) return { add: [], completeIds: [] };
  try {
    const parsed = planActionSchema.safeParse(JSON.parse(raw.slice(start, end + 1)));
    return parsed.success ? parsed.data : { add: [], completeIds: [] };
  } catch {
    return { add: [], completeIds: [] };
  }
}

/** Deterministic fallback so plan/list auto-capture works offline or without Gemini calls. */
export function mockExtractPlanActions(input: PlanActionInput): z.infer<typeof planActionSchema> {
  const text = input.userMessage.trim();
  const lower = text.toLowerCase();
  const add: Array<{ category: PlanCategory; title: string }> = [];
  const completeIds: string[] = [];

  // Completion check against open items
  if (/\b(done|finished|completed|bought|did it)\b/i.test(lower) || /تەواو|کڕیم|کردم/.test(text)) {
    for (const item of input.existingPlans) {
      if (item.done) continue;
      const words = item.title
        .toLowerCase()
        .split(/\s+/)
        .filter((w) => w.length >= 4);
      if (words.some((w) => lower.includes(w))) {
        completeIds.push(item.id);
        break;
      }
    }
  }

  // Addition patterns (EN + Sorani)
  const enMatch = text.match(
    /(?:remind me to|add to (?:my )?(?:plans?|list|goals?)|my goal is to|i need to buy|buy)\s+([^.!?\n]{3,90})/i,
  );
  const ckbMatch = text.match(/(?:لە بیرم مەچێت|بۆ لیست|پلانم ئەوەیە|ئامانجم ئەوەیە|بیکڕم|بکڕم)\s*[:：]?\s*([^\n.!؟]{3,90})/);

  if (enMatch?.[1]) {
    const raw = enMatch[1].trim();
    const category: PlanCategory = /\bgoal\b/i.test(lower)
      ? 'goal'
      : /\b(buy|list|grocer|tea|milk|bread)\b/i.test(lower)
        ? 'list'
        : 'plan';
    add.push({ category, title: raw.charAt(0).toUpperCase() + raw.slice(1) });
  } else if (ckbMatch?.[1]) {
    const raw = ckbMatch[1].trim();
    const category: PlanCategory = /ئامانج/.test(text)
      ? 'goal'
      : /لیست|بکڕ|بیکڕ/.test(text)
        ? 'list'
        : 'plan';
    add.push({ category, title: raw });
  }

  return { add, completeIds };
}

export async function extractPlanActions(input: PlanActionInput): Promise<PlanExtractionResult> {
  const existing = input.existingPlans ?? [];
  try {
    const parsed = hasRealProvider()
      ? parsePlanActions(
          await callModel({
            system: buildSystemPrompt(input.language),
            messages: [{ role: 'user', content: buildUserPrompt(input) }],
            model: config.ai.memoryModel,
            maxTokens: 220,
            temperature: 0,
          }),
        )
      : mockExtractPlanActions(input);

    const completeSet = new Set(parsed.completeIds);
    let completedCount = 0;
    let next = existing.map((item) => {
      if (!item.done && completeSet.has(item.id)) {
        completedCount += 1;
        return { ...item, done: true };
      }
      return item;
    });

    const seenTitles = new Set(next.map((item) => normalizeTitle(item.title)));
    const added: PlanItem[] = [];
    const now = new Date().toISOString();

    for (const candidate of parsed.add) {
      const key = normalizeTitle(candidate.title);
      if (!key || seenTitles.has(key)) continue;
      seenTitles.add(key);
      added.push({
        id: `plan_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        category: candidate.category,
        title: candidate.title.trim().slice(0, 140),
        done: false,
        createdAt: now,
      });
    }

    if (added.length > 0) {
      next = [...added, ...next].slice(0, 50);
    }

    return {
      next,
      changed: added.length > 0 || completedCount > 0,
      addedCount: added.length,
      completedCount,
    };
  } catch (err) {
    const detail = err instanceof ProviderError ? `${err.status} ${err.detail.slice(0, 120)}` : String(err);
    console.warn(`[plans] Auto-extraction skipped: ${detail}`);
    return { next: existing, changed: false, addedCount: 0, completedCount: 0 };
  }
}
