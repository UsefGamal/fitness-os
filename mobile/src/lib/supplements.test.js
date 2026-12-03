import { test } from 'node:test';
import assert from 'node:assert/strict';

import { addSupplement, MAX_SUPPLEMENTS, removeSupplement, supplementList, takenOn, toggleTaken } from './supplements.js';

test('a short own list: trimmed, no doubles, at most eight', () => {
  let d = {};
  d = addSupplement(d, '  Creatine   5 g ');
  d = addSupplement(d, 'creatine 5 g');
  d = addSupplement(d, '');
  assert.deepEqual(supplementList(d), ['Creatine 5 g']);
  for (let i = 0; i < 12; i += 1) d = addSupplement(d, `S${i}`);
  assert.equal(supplementList(d).length, MAX_SUPPLEMENTS);
});

test('ticks per day, untick, and a removed one stops showing', () => {
  let d = addSupplement(addSupplement({}, 'Creatine'), 'Vitamin D');
  d = toggleTaken(d, '2026-12-03', 'Creatine');
  d = toggleTaken(d, '2026-12-03', 'Vitamin D');
  assert.deepEqual(takenOn(d, '2026-12-03'), ['Creatine', 'Vitamin D']);
  d = toggleTaken(d, '2026-12-03', 'Vitamin D');
  assert.deepEqual(takenOn(d, '2026-12-03'), ['Creatine']);
  assert.deepEqual(takenOn(d, '2026-12-04'), []);
  d = removeSupplement(d, 'Creatine');
  assert.deepEqual(takenOn(d, '2026-12-03'), []);
  assert.equal(toggleTaken(d, '2026-12-03', 'Creatine'), d);
  d = addSupplement(d, 'creatine');
  assert.deepEqual(takenOn(d, '2026-12-03'), ['creatine']);
});

test('whatever an imported file holds is read safely', () => {
  assert.deepEqual(supplementList({ supplements: { list: 'x' } }), []);
  assert.deepEqual(supplementList({ supplements: { list: [null, 3, 'Fish oil'] } }), ['3', 'Fish oil']);
  assert.deepEqual(takenOn({ supplements: { list: ['A'], days: { '2026-12-03': 'A' } } }, '2026-12-03'), []);
  const a = addSupplement({}, 'A');
  assert.equal(toggleTaken(a, 'bad', 'A'), a);
});
