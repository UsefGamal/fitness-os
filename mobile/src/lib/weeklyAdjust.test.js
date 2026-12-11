import assert from 'node:assert/strict';
import test from 'node:test';

import { addDays } from './dates.js';
import { emptyData } from './data.js';
import { content } from './testContent.js';
import { weeklyAdjust } from './weeklyAdjust.js';

const SLOTS = ['breakfast', 'lunch', 'dinner'];
const TODAY = '2026-11-15'; // a Sunday
const targets = { source: 'profile', mode: 'lose', kcal: 2000, tdee: 2900 };
const args = { targets, slots: SLOTS, minKcal: 1500, today: TODAY };
const days = (n, fn) => Array.from({ length: n }, (_, i) => fn(addDays(TODAY, -i)));
const gym = (id, date) => ({ id, log_date: date, workout_type: 'gym', finished_at: 1, sets: [] });
// Four hard weeks before this one, on a plan.
const hard = () => ({ ...emptyData(content), workouts: [gym(1, '2026-10-19'), gym(2, '2026-10-26'), gym(3, '2026-11-02'), gym(4, '2026-11-09')] });
// Three flat weeks on a cut with every meal ticked.
const flat = (d) => ({
  ...d,
  profile: { ...d.profile, date_of_birth: '1990-01-01' },
  safety: { ...d.safety, gates: {} },
  goals: [{ id: 'g1', set_on: '2026-09-01', direction: 'lose', ended_on: null }],
  body_logs: days(28, (date) => ({ log_date: date, weight_kg: 85 })).reverse(),
  meal_logs: days(21, (date) => SLOTS.map((s) => ({ log_date: date, meal_slot: s, completed: true }))).flat(),
});

test('T-25: one change a week: calories first, then recovery, else keep going', () => {
  assert.deepEqual(weeklyAdjust(emptyData(content), args), { kind: 'keep' });
  assert.deepEqual(weeklyAdjust(hard(), args), { kind: 'recovery', weeks: 4 });
  const both = flat(hard());
  assert.equal(weeklyAdjust(both, args).kind, 'target');
  assert.equal(weeklyAdjust(both, args).dir, 'down');
});

test('T-25: calories hidden or a limit on: never a calorie change, the next one instead', () => {
  const both = flat(hard());
  assert.equal(weeklyAdjust({ ...both, safety: { ...both.safety, hide_kcal: true } }, args).kind, 'recovery');
  assert.equal(weeklyAdjust({ ...both, safety: { ...both.safety, gates: { no_deficit: true } } }, args).kind, 'recovery');
});
