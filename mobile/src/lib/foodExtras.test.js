import assert from 'node:assert/strict';
import test from 'node:test';

import { emptyData, mealLog } from './data.js';
import { addExtra, EXTRA_SLOT, extrasOn, extrasTotals, MAX_EXTRAS_A_DAY, removeExtra, repeatChoices, repeatDay } from './foodExtras.js';
import { tickMeal } from './meals.js';
import { logCustomMeal, myFoods } from './myFoods.js';
import { content } from './testContent.js';

const base = () => emptyData(content);
const SLOTS = ['breakfast', 'lunch', 'dinner'];
const Y = '2026-12-02';
const T = '2026-12-03';

test('add extras to a meal and the Extra slot; totals; remove', () => {
  let d = addExtra(base(), T, 'lunch', { name: 'Apple', kcal: 80, protein: 0 });
  d = addExtra(d, T, 'lunch', { name: '', kcal: 200, protein: 20 });
  d = addExtra(d, T, EXTRA_SLOT, { name: 'Shake', kcal: 150, protein: 30, carbs: 5 });
  assert.equal(extrasOn(d, T).length, 3);
  assert.equal(extrasOn(d, T, 'lunch').length, 2);
  assert.deepEqual(extrasTotals(extrasOn(d, T)), { kcal: 430, protein: 50, carbs: 5, fat: 0 });
  assert.deepEqual(myFoods(d).map((f) => f.name), ['Shake', 'Apple'], 'named foods are remembered, unnamed ones not');
  const id = extrasOn(d, T, 'lunch')[0].id;
  d = removeExtra(d, id);
  assert.equal(extrasOn(d, T, 'lunch').length, 1);
  assert.equal(removeExtra(d, 999), d);
});

test('bad food and the daily cap are refused', () => {
  const d = base();
  assert.equal(addExtra(d, T, 'lunch', { kcal: 10, protein: 50 }), d);
  let full = d;
  for (let i = 0; i < MAX_EXTRAS_A_DAY; i += 1) full = addExtra(full, T, EXTRA_SLOT, { kcal: 10, protein: 0 });
  assert.equal(addExtra(full, T, EXTRA_SLOT, { kcal: 10, protein: 0 }), full);
});

test('repeat yesterday copies ticked meals with their numbers, something else and extras', () => {
  let d = tickMeal(base(), Y, 'breakfast', { key: 'a', kcal: 500, protein: 40, carbs: 50, fat: 10 }, true);
  d = logCustomMeal(d, Y, 'lunch', { name: 'Shawarma', kcal: 700, protein: 35 });
  d = addExtra(d, Y, 'lunch', { name: 'Ayran', kcal: 90, protein: 5 });
  d = addExtra(d, Y, EXTRA_SLOT, { name: 'Dates', kcal: 120, protein: 1 });
  // Dinner was ticked today already: it is not open.
  d = tickMeal(d, Y, 'dinner', { key: 'b', kcal: 600, protein: 50 }, true);
  d = tickMeal(d, T, 'dinner', { key: 'c', kcal: 300, protein: 30 }, true);
  const choices = repeatChoices(d, Y, T, SLOTS);
  assert.deepEqual(choices.map((c) => [c.slot, c.open]), [['breakfast', true], ['lunch', true], ['dinner', false], [EXTRA_SLOT, true]]);
  const r = repeatDay(d, Y, T, SLOTS, ['breakfast', 'lunch', 'dinner', EXTRA_SLOT]);
  assert.deepEqual(mealLog(r, T, 'breakfast').eaten, { kcal: 500, protein: 40, carbs: 50, fat: 10, fiber: 0 });
  assert.equal(mealLog(r, T, 'breakfast').option_key, 'a');
  assert.equal(mealLog(r, T, 'lunch').custom.name, 'Shawarma');
  assert.equal(mealLog(r, T, 'dinner').option_key, 'c', 'a logged meal is never overwritten');
  assert.deepEqual(extrasOn(r, T).map((e) => e.name), ['Ayran', 'Dates']);
  assert.equal(new Set(extrasOn(r).map((e) => e.id)).size, extrasOn(r).length, 'ids stay unique');
  // Copy one meal only.
  const one = repeatDay(d, Y, T, SLOTS, ['lunch']);
  assert.equal(mealLog(one, T, 'breakfast'), null);
  assert.equal(extrasOn(one, T).length, 1);
});

test('nothing logged yesterday gives no choices; bad rows are ignored', () => {
  assert.deepEqual(repeatChoices(base(), Y, T, SLOTS), []);
  assert.deepEqual(extrasOn({ food_extras: [null, { id: 1 }] }, T), []);
});

test('a snack added today does not block copying the meal; the same extra is not copied twice', () => {
  let d = tickMeal(base(), Y, 'lunch', { key: 'a', kcal: 500, protein: 40 }, true);
  d = addExtra(d, Y, 'lunch', { name: 'Ayran', kcal: 90, protein: 5 });
  d = addExtra(d, T, 'lunch', { name: 'Ayran', kcal: 90, protein: 5 });
  const [lunch] = repeatChoices(d, Y, T, SLOTS);
  assert.equal(lunch.open, true);
  assert.equal(lunch.extras.length, 0);
  const r = repeatDay(d, Y, T, SLOTS, ['lunch']);
  assert.equal(mealLog(r, T, 'lunch').completed, true);
  assert.equal(extrasOn(r, T, 'lunch').length, 1);
});

test('extras with bad numbers from a file are dropped on read', () => {
  const d = { food_extras: [{ id: 1, log_date: T, meal_slot: 'lunch', kcal: 99999, protein: 1 }, { id: 2, log_date: T, meal_slot: 'lunch', name: 'Ok', kcal: 100, protein: 5 }] };
  assert.deepEqual(extrasOn(d, T).map((e) => e.id), [2]);
});

test('T-33: a food with no carbs or fat given makes the day read low, and says so', async () => {
  const { macrosUnknown } = await import('./foodExtras.js');
  assert.equal(macrosUnknown([{ kcal: 100, protein: 5, carbs: 10, fat: 2 }]), false);
  assert.equal(macrosUnknown([{ kcal: 100, protein: 5, carbs: 10 }]), true);
  assert.equal(macrosUnknown([{ kcal: 100, protein: 5, carbs: 0, fat: 0 }]), false);
  assert.equal(macrosUnknown([]), false);
  assert.equal(macrosUnknown(null), false);
});
