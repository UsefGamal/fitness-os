// Measured maintenance (charts step 5, BI-13).
import assert from 'node:assert/strict';
import test from 'node:test';

import { addDays } from './dates.js';
import { measuredBurn } from './measuredBurn.js';

const TODAY = '2026-11-19';
const SLOTS = ['breakfast', 'lunch', 'dinner'];
// 0.5 kg a week down, every day, with a little noise.
const logs = Array.from({ length: 28 }, (_, i) => ({ log_date: addDays(TODAY, -27 + i), weight_kg: Math.round((95 - (i * 0.5) / 7 + (i % 3 === 0 ? 0.2 : 0)) * 10) / 10 }));
const meals = (days, kcal = 600) => days.flatMap((d) => SLOTS.map((s) => ({ log_date: d, meal_slot: s, completed: true, eaten: { kcal } })));
const allDays = Array.from({ length: 28 }, (_, i) => addDays(TODAY, -i));
const base = { profile: { birth_year: 1990 }, settings: {}, goals: [{ direction: 'lose', set_on: '2026-09-01' }], body_logs: logs };

test('burn = eaten + 7700 x loss a day, as a range around the model', () => {
  const r = measuredBurn({ ...base, meal_logs: meals(allDays) }, SLOTS, TODAY, 2400);
  assert.equal(r.ready, true);
  assert.equal(r.eaten, 1800);
  // 0.5 kg a week = 550 kcal a day over 1800.
  assert.ok(r.mid >= 2250 && r.mid <= 2450, String(r.mid));
  assert.ok(r.low <= r.mid && r.mid <= r.high);
  assert.equal(r.low % 50, 0);
  assert.equal(r.diff, 2400 - r.mid);
  assert.equal(r.days, 28);
});

test('gates: too few meals, too few full days, water weeks, hidden calories', () => {
  assert.equal(measuredBurn({ ...base, meal_logs: meals(allDays.slice(0, 20)) }, SLOTS, TODAY).reason, 'meals');
  // 20 full days + 8 days with two of three meals: 89% of meals, 1 full day short.
  const part = [...meals(allDays.slice(0, 20)), ...allDays.slice(20).flatMap((d) => SLOTS.slice(0, 2).map((s) => ({ log_date: d, meal_slot: s, completed: true, eaten: { kcal: 600 } })))];
  const r = measuredBurn({ ...base, meal_logs: part }, SLOTS, TODAY);
  assert.deepEqual([r.reason, r.need], ['days', 1]);
  assert.equal(measuredBurn({ ...base, goals: [{ direction: 'lose', set_on: addDays(TODAY, -5) }], meal_logs: meals(allDays) }, SLOTS, TODAY).reason, 'water');
  assert.equal(measuredBurn({ ...base, body_logs: logs.slice(-5), meal_logs: meals(allDays) }, SLOTS, TODAY).reason, 'weigh');
  assert.equal(measuredBurn({ ...base, safety: { hide_kcal: true }, meal_logs: meals(allDays) }, SLOTS, TODAY).reason, 'hidden');
});

// Edges found by a mutation test (3 Dec 2026).
test('every gate says not ready, not only its reason', () => {
  const all = { ...base, meal_logs: meals(allDays) };
  for (const d of [
    { ...all, safety: { hide_kcal: true } },
    { ...all, safety: { gates: { no_deficit: true } } },
    { ...all, profile: { date_of_birth: addDays(TODAY, -16 * 366) } },
    { ...all, diet: { ramadan: { from: addDays(TODAY, -3), to: addDays(TODAY, 20) } } },
  ]) assert.deepEqual(measuredBurn(d, SLOTS, TODAY), { ready: false, reason: 'hidden' });
  assert.equal(measuredBurn({ ...all, body_logs: logs.slice(-5) }, SLOTS, TODAY).ready, false);
  assert.equal(measuredBurn({ ...base, meal_logs: [] }, SLOTS, TODAY).ready, false);
  assert.deepEqual(measuredBurn(all, [], TODAY), { ready: false, reason: 'meals' }, 'no meal slots');
});

test('only ticked meals in the last 28 days and in the plan\'s slots count', () => {
  const ok = measuredBurn({ ...base, meal_logs: meals(allDays) }, SLOTS, TODAY);
  const noise = [
    ...meals([addDays(TODAY, -28), addDays(TODAY, 1)], 5000), // outside the window
    ...allDays.map((d) => ({ log_date: d, meal_slot: 'lunch', completed: false, eaten: { kcal: 5000 } })),
    ...allDays.map((d) => ({ log_date: d, meal_slot: 'snack', completed: true, eaten: { kcal: 5000 } })),
  ];
  const r = measuredBurn({ ...base, meal_logs: [...noise, ...meals(allDays)] }, SLOTS, TODAY);
  assert.equal(r.eaten, ok.eaten);
  assert.equal(r.mid, ok.mid);
  // Exactly 21 full days is enough.
  const part = [...meals(allDays.slice(0, 21)), ...allDays.slice(21).flatMap((d) => SLOTS.slice(0, 2).map((s) => ({ log_date: d, meal_slot: s, completed: true, eaten: { kcal: 600 } })))];
  assert.equal(measuredBurn({ ...base, meal_logs: part }, SLOTS, TODAY).ready, true);
});

test('a day with a food saved while Hide calories was on is not a full day', () => {
  const guessed = allDays.slice(0, 8);
  const rows = meals(allDays).map((m) => (guessed.includes(m.log_date) && m.meal_slot === 'lunch' ? { ...m, eaten: null, custom: { name: 'x', kcal: 500, protein: 20, kcal_guess: true } } : m));
  const r = measuredBurn({ ...base, meal_logs: rows }, SLOTS, TODAY);
  assert.deepEqual([r.reason, r.need], ['days', 1]);
  const extra = measuredBurn({ ...base, meal_logs: meals(allDays), food_extras: guessed.map((d, i) => ({ id: i + 1, log_date: d, meal_slot: 'lunch', name: '', kcal: 300, protein: 5, kcal_guess: true })) }, SLOTS, TODAY);
  assert.deepEqual([extra.reason, extra.need], ['days', 1]);
});
