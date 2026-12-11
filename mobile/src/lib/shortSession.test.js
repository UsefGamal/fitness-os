import assert from 'node:assert/strict';
import { test } from 'node:test';

import { shortKeep, shortMinutes } from './shortSession.js';
import { applyTweaks, emptyTweaks, skipToEnd, swapFor } from './tweaks.js';

const ex = (name, sets = 3, rest = '2 min', pair = undefined) => ({ name, sets, reps: '8-10', rest, ...(pair ? { pair } : {}) });
const day = (list) => ({ key: 'upper', label: 'Upper', exercises: list, cardio_after: { minutes: 10 } });

test('keeps the first 2 or 3 exercises, about 30 minutes', () => {
  const long = day([ex('Bench'), ex('Row'), ex('Press'), ex('Pulldown'), ex('Curl'), ex('Pushdown')]);
  assert.equal(shortKeep(long), 3);
  assert.equal(shortMinutes(long, 3), 25);
  // Heavy sets with long rests: only 2.
  assert.equal(shortKeep(day([ex('Squat', 5, '3 min'), ex('Bench', 5, '3 min'), ex('Row', 5, '3 min'), ex('Curl')])), 2);
  // Quick sets: 3.
  assert.equal(shortKeep(day([ex('A', 2, '60 s'), ex('B', 2, '60 s'), ex('C', 2, '60 s'), ex('D', 3), ex('E', 3), ex('F', 3)])), 3);
});

test('nothing to cut: already short, or 2 exercises', () => {
  assert.equal(shortKeep(day([ex('A', 2, '60 s'), ex('B', 2, '60 s'), ex('C', 2, '60 s')])), null);
  assert.equal(shortKeep(day([ex('A', 6, '3 min'), ex('B', 6, '3 min')])), null);
  assert.equal(shortKeep(null), null);
});

test('a superset is never split', () => {
  const d = day([ex('Squat', 5, '3 min'), ex('Curl', 3, '60 s', 'A1'), ex('Pushdown', 3, '60 s', 'A2'), ex('Row'), ex('Press')]);
  assert.equal(shortKeep(d), 3);
  // Whole superset past 30 min: stop before it.
  const big = day([ex('A', 2, '60 s'), ex('B', 2, '60 s'), ex('C', 5, '3 min', 'A1'), ex('D', 5, '3 min', 'A2'), ex('E')]);
  assert.equal(shortKeep(big), 2);
});

test('tweaks.keep: only those exercises today, plan sets unchanged; skip still works', () => {
  const d = day([ex('Bench'), ex('Row'), ex('Press'), ex('Curl')]);
  const t = { ...emptyTweaks(4), keep: 2 };
  assert.deepEqual(applyTweaks(d, t).exercises.map((e) => [e.name, e.sets]), [['Bench', 3], ['Row', 3]]);
  const skipped = skipToEnd(t, 4, 0);
  assert.deepEqual(applyTweaks(d, skipped).exercises.map((e) => e.name), ['Row', 'Bench']);
  assert.equal(skipped.keep, 2);
  assert.equal(applyTweaks(d, swapFor(t, 4, 1, 'Cable Row')).exercises[1].name, 'Cable Row');
  // No keep, or a keep that cuts nothing: the whole day.
  assert.equal(applyTweaks(d, emptyTweaks(4)).exercises.length, 4);
  assert.equal(applyTweaks(d, { ...emptyTweaks(4), keep: 9 }).exercises.length, 4);
});
