// Quick self-check for memory recall: `npx tsx src/modules/memory/recall.check.ts`
import assert from 'node:assert/strict';
import type { MemoryRecord } from '@kac/shared';
import { recallMemories, topicWords } from './recall.js';

const mem = (i: number, content: string, category: MemoryRecord['category'] = 'note'): MemoryRecord => ({
  id: `m${i}`,
  userId: 'u',
  characterId: 'hawre',
  category,
  content,
  isActive: true,
  createdAt: new Date(2026, 0, 30 - i).toISOString(),
  updatedAt: new Date(2026, 0, 30 - i).toISOString(),
});

// Newest first: 30 filler memories, and an old one about the guitar.
const memories = [
  ...Array.from({ length: 30 }, (_, i) => mem(i, `Filler fact number ${i} about weather`)),
  mem(40, 'Wants to learn the guitar this year', 'goal'),
  mem(41, 'دەیەوێت فێری گیتار ببێت', 'goal'),
];

const picked = recallMemories(memories, 'I practised my guitar today');
assert.ok(picked.length <= 20, 'at most 20');
assert.ok(picked.some((m) => m.id === 'm40'), 'recalls the old English guitar memory');
assert.ok(picked.some((m) => m.id === 'm0'), 'keeps the newest memory');

const pickedCkb = recallMemories(memories, 'ئەمڕۆ گیتارم ژەنی');
assert.ok(pickedCkb.some((m) => m.id === 'm41'), 'recalls the Sorani guitar memory');

assert.equal(recallMemories(memories.slice(0, 5), 'x').length, 5, 'small notebooks are passed whole');
assert.ok(topicWords('كتێبەکان').has('کتێب'), 'folds Arabic kaf and strips the plural');
console.log('recall checks passed');
