import { test } from 'node:test';
import assert from 'node:assert/strict';

import { parseFood, parseSet, wordsToNumbers } from './voiceParse.js';

test('spoken numbers become digits', () => {
  assert.equal(wordsToNumbers('one hundred and twenty two point five kilos'), '122.5 kg');
  assert.equal(wordsToNumbers('sixty two and a half kg'), '62.5 kg');
  assert.equal(wordsToNumbers('eight reps'), '8 reps');
  assert.equal(wordsToNumbers('100x8'), '100 by 8');
});

test('a set: kg and reps in any order, or "100 by 8"', () => {
  assert.deepEqual(parseSet('100 kilos for 8 reps'), { kg: 100, reps: 8 });
  assert.deepEqual(parseSet('eight reps at sixty kg'), { kg: 60, reps: 8 });
  assert.deepEqual(parseSet('100 by 8'), { kg: 100, reps: 8 });
  assert.deepEqual(parseSet('60 kilos for 8'), { kg: 60, reps: 8 });
  assert.deepEqual(parseSet('sixty kilos times ten'), { kg: 60, reps: 10 });
  assert.deepEqual(parseSet('62.5 kg'), { kg: 62.5 });
  assert.deepEqual(parseSet('twelve'), { reps: 12 });
  assert.deepEqual(parseSet('forty five seconds'), { secs: 45 });
});

test('a set: nothing heard, or numbers out of range, fill nothing', () => {
  assert.deepEqual(parseSet(''), {});
  assert.deepEqual(parseSet('hello there'), {});
  assert.deepEqual(parseSet('900 kg for 500 reps'), {});
});

test('food: a name, kcal and protein', () => {
  assert.deepEqual(parseFood('chicken shawarma 600 calories 35 grams of protein'), { name: 'Chicken shawarma', kcal: 600, protein: 35 });
  assert.deepEqual(parseFood('two eggs with toast protein 15 and 300 kcal'), { name: '2 eggs toast', kcal: 300, protein: 15 });
  assert.deepEqual(parseFood('koshari'), { name: 'Koshari' });
  assert.deepEqual(parseFood(''), {});
});
