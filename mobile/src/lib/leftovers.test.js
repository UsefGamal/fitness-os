import { test } from 'node:test';
import assert from 'node:assert/strict';

import { applyLeftovers, cookedTwiceOn, cookTwice, LEFTOVER_KEY, leftoverOn, shoppingDay, undoCookTwice } from './leftovers.js';
import { setMeal } from './data.js';

const opt = { key: 'koshari', name: 'Koshari', kcal: 600, protein: 20, items: ['rice_100g', 'lentils_50g'], swapped: true };
const day = { meals: [{ slot: 'lunch', options: [{ key: 'option_a', name: 'Plan lunch', kcal: 500, protein: 30, portions: [{ key: 'chicken_100g', units: 1.5 }] }] }] };
const empty = () => ({ meal_logs: [] });

test('cook twice fills tomorrow with a copy, picked', () => {
  const d = cookTwice(empty(), '2026-12-03', 'lunch', opt);
  assert.equal(cookedTwiceOn(d, '2026-12-03', 'lunch').to, '2026-12-04');
  const row = leftoverOn(d, '2026-12-04', 'lunch');
  assert.equal(row.option.name, 'Koshari');
  assert.equal(row.option.swapped, undefined);
  assert.equal(d.meal_logs.find((m) => m.log_date === '2026-12-04').option_key, LEFTOVER_KEY);
  const shown = applyLeftovers(day, '2026-12-04', d).meals[0].options[0];
  assert.equal(shown.key, LEFTOVER_KEY);
  assert.equal(shown.leftover, true);
  assert.equal(shown.from, '2026-12-03');
  assert.equal(applyLeftovers(day, '2026-12-05', d), day);
});

test('a leftover is not cooked twice again, and a logged tomorrow is left alone', () => {
  const d = cookTwice(empty(), '2026-12-03', 'lunch', opt);
  const shown = applyLeftovers(day, '2026-12-04', d).meals[0].options[0];
  assert.equal(cookTwice(d, '2026-12-04', 'lunch', shown), d);
  const eaten = { meal_logs: [{ id: 1, log_date: '2026-12-04', meal_slot: 'lunch', completed: true, option_key: 'option_a' }] };
  assert.equal(cookTwice(eaten, '2026-12-03', 'lunch', opt), eaten);
});

test('undo puts tomorrow back on the plan, but never an eaten leftover', () => {
  const d = cookTwice(empty(), '2026-12-03', 'lunch', opt);
  const back = undoCookTwice(d, '2026-12-03', 'lunch');
  assert.equal(leftoverOn(back, '2026-12-04', 'lunch'), null);
  assert.equal(back.meal_logs[0].option_key, null);
  const ate = { ...d, meal_logs: d.meal_logs.map((m) => ({ ...m, completed: true })) };
  assert.equal(undoCookTwice(ate, '2026-12-03', 'lunch'), ate);
});

test('back to the plan on the leftover day ends the leftover, so nothing is bought twice', () => {
  const d = setMeal(cookTwice(empty(), '2026-12-03', 'lunch', opt), '2026-12-04', 'lunch', { option_key: 'option_a' });
  assert.equal(cookedTwiceOn(d, '2026-12-03', 'lunch'), null);
  assert.equal(shoppingDay(day, '2026-12-03', d), day);
  // Cooking twice again replaces the old row.
  const again = cookTwice(d, '2026-12-03', 'lunch', opt);
  assert.equal(again.leftovers.length, 1);
});

test('shopping buys double on the cook day and nothing for the leftover', () => {
  const d = cookTwice(empty(), '2026-12-03', 'lunch', opt);
  const cook = shoppingDay(day, '2026-12-03', d).meals[0].options[0];
  assert.deepEqual(cook.portions, [{ key: 'chicken_100g', units: 3 }]);
  const withItems = { meals: [{ slot: 'lunch', options: [{ key: 'b', items: ['egg_1'] }] }] };
  assert.deepEqual(shoppingDay(withItems, '2026-12-03', d).meals[0].options[0].portions, [{ key: 'egg_1', units: 2 }]);
  const next = shoppingDay(applyLeftovers(day, '2026-12-04', d), '2026-12-04', d).meals[0].options[0];
  assert.deepEqual(next.portions, []);
  assert.equal(shoppingDay(day, '2026-12-06', d), day);
});

test('bad rows are ignored', () => {
  const logs = [{ log_date: '2026-12-04', meal_slot: 'lunch', option_key: LEFTOVER_KEY }];
  const bad = [null, { to: 3 }, { from: '2026-12-03', to: '2026-12-04', slot: 'lunch' }, { from: '2026-12-03', to: '2026-12-04', slot: 'lunch', option: { portions: 'x' } }, { from: '2026-12-03', to: '2026-12-04', slot: 'lunch', option: { items: ['a'], kcal: '9' } }];
  assert.equal(leftoverOn({ meal_logs: logs, leftovers: bad }, '2026-12-04', 'lunch'), null);
  assert.equal(leftoverOn({}, '2026-12-04', 'lunch'), null);
});

// Edges found by a mutation test (3 Dec 2026).
test('cooking twice again replaces the old row, and undo removes it', () => {
  const other = { ...opt, key: 'molokhia', name: 'Molokhia' };
  let d = cookTwice(empty(), '2026-12-03', 'lunch', opt);
  d = cookTwice(d, '2026-12-03', 'lunch', other); // changed their mind the same day
  assert.equal(d.leftovers.length, 1);
  assert.equal(leftoverOn(d, '2026-12-04', 'lunch').option.key, 'molokhia');
  // Dinner the same day is its own row.
  d = cookTwice(d, '2026-12-03', 'dinner', opt);
  assert.equal(d.leftovers.length, 2);
  // Undo takes out only that row, so the file doesn't keep dead rows.
  const back = undoCookTwice(d, '2026-12-03', 'lunch');
  assert.deepEqual(back.leftovers.map((l) => l.slot), ['dinner']);
  assert.equal(cookedTwiceOn(back, '2026-12-03', 'dinner').option.key, 'koshari');
});

test('a row with a broken portion or a text kcal is ignored', () => {
  const row = (option) => ({ from: '2026-12-03', to: '2026-12-04', slot: 'lunch', option });
  const picked = setMeal({ meal_logs: [] }, '2026-12-04', 'lunch', { option_key: LEFTOVER_KEY });
  const on = (option) => leftoverOn({ ...picked, leftovers: [row(option)] }, '2026-12-04', 'lunch');
  assert.ok(on({ key: 'a', portions: [{ key: 'rice_100g', units: 1 }] }));
  assert.equal(on({ key: 'a', portions: [{ key: 'rice_100g', units: '1' }] }), null);
  assert.equal(on({ key: 'a', portions: [{ key: 7, units: 1 }] }), null);
  assert.equal(on({ key: 'a', items: ['rice_100g', 3] }), null);
  assert.equal(on({ key: 'a', items: ['rice_100g'], kcal: '600' }), null);
  assert.equal(on({ key: 'a', items: ['rice_100g'], kcal: Infinity }), null);
});
