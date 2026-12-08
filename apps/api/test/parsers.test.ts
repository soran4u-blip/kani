// Checks how the API reads the model's JSON replies. These go through zod, so
// a change in zod's behaviour would show up here as dropped plans or memories.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseMoment } from '../src/modules/companion/daily.js';
import { parseExtraction } from '../src/modules/memory/extractor.js';
import { parsePlanActions } from '../src/modules/memory/planExtractor.js';

test('plan actions: reads items, fills defaults, ignores chatter around the JSON', () => {
  const raw = 'Sure! {"add":[{"title":"  Buy bread  "},{"category":"goal","title":"Run 5 km"}]} done';
  assert.deepEqual(parsePlanActions(raw), {
    add: [
      { category: 'plan', title: 'Buy bread' },
      { category: 'goal', title: 'Run 5 km' },
    ],
    completeIds: [],
  });
});

test('plan actions: Sorani titles and completions', () => {
  const raw = '{"add":[{"category":"list","title":"نان بکڕە"}],"completeIds":["p1"]}';
  assert.deepEqual(parsePlanActions(raw), {
    add: [{ category: 'list', title: 'نان بکڕە' }],
    completeIds: ['p1'],
  });
});

test('plan actions: anything invalid gives an empty result', () => {
  const empty = { add: [], completeIds: [] };
  assert.deepEqual(parsePlanActions('no json here'), empty);
  assert.deepEqual(parsePlanActions('{"add":[{"title":"x"}]}'), empty); // title too short
  assert.deepEqual(parsePlanActions('{"add":[{"category":"chore","title":"Wash"}]}'), empty);
  assert.deepEqual(
    parsePlanActions(JSON.stringify({ add: [1, 2, 3, 4].map((n) => ({ title: `Task ${n}` })) })),
    empty, // more than 3
  );
  assert.deepEqual(parsePlanActions('{"add": [}'), empty);
});

test('memories: known categories kept, unknown become notes, bad entries drop all', () => {
  const raw = '{"memories":[{"category":"goal","content":"Wants to learn guitar"},{"category":"hobby","content":" لە هەولێر دەژی "}]}';
  assert.deepEqual(parseExtraction(raw), [
    { category: 'goal', content: 'Wants to learn guitar' },
    { category: 'note', content: 'لە هەولێر دەژی' },
  ]);
  assert.deepEqual(parseExtraction('{}'), []);
  assert.deepEqual(parseExtraction('{"memories":[{"category":"goal","content":"x"}]}'), []);
  assert.deepEqual(parseExtraction('nothing'), []);
});

test('daily moment: trims fields and rejects missing or oversized ones', () => {
  assert.deepEqual(parseMoment('{"line":"  Good morning  ","activity":"Watering trees"}'), {
    line: 'Good morning',
    activity: 'Watering trees',
  });
  assert.equal(parseMoment('{"line":"Hi"}'), null);
  assert.equal(parseMoment(JSON.stringify({ line: 'a'.repeat(161), activity: 'Tea' })), null);
  assert.equal(parseMoment('not json'), null);
});
