import type { MemoryRecord } from '@kac/shared';

/**
 * Picks the memories worth putting in the prompt for this turn: the ones that
 * share words with what is being talked about, plus the newest few, so the
 * companion brings up an old memory when it matters instead of only recent ones.
 *
 * Plain word overlap works for Sorani and English without an embedding model;
 * it can be swapped for vector search later behind the same function.
 */

const RELEVANT_LIMIT = 12;
const RECENT_LIMIT = 8;
const TOTAL_LIMIT = 20;

/** Arabic-script letters that Sorani writes in several ways, folded to one form. */
const FOLD: Record<string, string> = {
  'ي': 'ی',
  'ى': 'ی',
  'ك': 'ک',
  'ة': 'ە',
  'ھ': 'ه',
  'ؤ': 'و',
  'إ': 'ا',
  'أ': 'ا',
  'آ': 'ا',
};

/** Common short words that say nothing about the topic. */
const STOP = new Set([
  'the', 'and', 'for', 'you', 'your', 'with', 'that', 'this', 'have', 'has', 'was', 'are', 'but',
  'not', 'about', 'what', 'when', 'from', 'they', 'them', 'his', 'her', 'she', 'him', 'its', 'our',
  'لە', 'بە', 'بۆ', 'و', 'کە', 'ئەو', 'ئەم', 'من', 'تۆ', 'یان', 'دا', 'لەگەڵ', 'چی', 'زۆر', 'هەر',
  'ئەوە', 'ئەمە', 'هەیە', 'نییە', 'دەکات', 'بوو', 'بێت',
]);

/** Words of a text, folded and stripped of short suffixes so related forms match. */
export function topicWords(text: string): Set<string> {
  const folded = text
    .toLowerCase()
    .replace(/[ً-ٰٟ]/g, '') // Arabic diacritics
    .replace(/[يىكةھؤإأآ]/g, (c) => FOLD[c] ?? c)
    .replace(/[^\p{L}\p{N}\s]/gu, ' ');
  const words = new Set<string>();
  for (const raw of folded.split(/\s+/)) {
    if (raw.length < 3 || STOP.has(raw)) continue;
    // Drop common plural/definite endings so "goals"/"goal" and "کتێبەکان"/"کتێب" meet.
    const stem = raw.replace(/(ەکان|ەکە|کان|ان|ەوە|s)$/u, '');
    words.add(stem.length >= 3 ? stem : raw);
  }
  return words;
}

/**
 * Same word, or one is the other plus an ending ("گیتارم" / "گیتار", "practised" /
 * "practise"), which covers most Sorani suffixes without a stemmer.
 */
function matches(word: string, wanted: Set<string>): boolean {
  if (wanted.has(word)) return true;
  if (word.length < 4) return false;
  for (const w of wanted) {
    if (w.length < 4) continue;
    const [short, long] = w.length <= word.length ? [w, word] : [word, w];
    if (long.startsWith(short) && long.length - short.length <= 3) return true;
  }
  return false;
}

/**
 * @param memories newest first, as the repository returns them
 * @param context the user's message and a little recent conversation
 */
export function recallMemories(memories: MemoryRecord[], context: string): MemoryRecord[] {
  const active = memories.filter((m) => m.isActive);
  if (active.length <= TOTAL_LIMIT) return active;

  const wanted = topicWords(context);
  const scored = active
    .map((m, index) => {
      const words = topicWords(m.content);
      let overlap = 0;
      for (const w of words) if (matches(w, wanted)) overlap++;
      // Goals and life events are worth recalling a little more readily.
      const weight = m.category === 'goal' || m.category === 'life_event' ? 1.25 : 1;
      return { m, index, score: overlap * weight };
    })
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, RELEVANT_LIMIT)
    .map((s) => s.m);

  const picked = new Map<string, MemoryRecord>();
  for (const m of scored) picked.set(m.id, m);
  for (const m of active) {
    if (picked.size >= TOTAL_LIMIT) break;
    if (picked.size >= scored.length + RECENT_LIMIT) break;
    picked.set(m.id, m);
  }
  // Keep newest-first order in the prompt.
  return active.filter((m) => picked.has(m.id));
}
