import { test } from 'node:test';
import assert from 'node:assert/strict';

import { monthOf, monthRecap, recapMonths } from './monthRecap.js';

const data = {
  settings: {},
  exercises: [{ id: 1, name: 'Back Squat', muscle_group: 'Legs' }, { id: 2, name: 'Bench Press', muscle_group: 'Chest' }],
  workouts: [
    { log_date: '2026-11-02', finished_at: 1, duration_min: 50, sets: [{ exercise_id: 1, reps: 8, weight_kg: 80 }, { exercise_id: 1, reps: 8, weight_kg: 80 }, { exercise_id: 2, reps: 8, weight_kg: 60 }] },
    { log_date: '2026-11-02', finished_at: 2, duration_min: 10, sets: [] },
    { log_date: '2026-11-20', finished_at: 3, duration_min: 40, sets: [{ exercise_id: 2, reps: 10, weight_kg: 50, set_type: 'warmup' }] },
    { log_date: '2026-12-01', started_at: 5, sets: [] },
  ],
  meal_logs: [{ log_date: '2026-11-02', completed: true }, { log_date: '2026-11-02', completed: true }, { log_date: '2026-11-03', completed: true }],
};

test('month helpers', () => {
  assert.equal(monthOf('2026-12-11'), '2026-12');
  assert.equal(monthOf('2026-01-31', -1), '2025-12');
});

test('a month of effort: days, sessions, minutes, work sets, top group and move, full meal days', () => {
  assert.deepEqual(monthRecap(data, '2026-11', 2), {
    month: '2026-11', days: 2, sessions: 3, minutes: 100, workSets: 3,
    topGroup: { name: 'Legs', sets: 2 }, topMove: { name: 'Back Squat', sets: 2 }, mealDays: 1,
  });
});

test('nothing finished, a bad month, or meals off', () => {
  assert.equal(monthRecap(data, '2026-12', 2), null, 'an unfinished session is not a recap');
  assert.equal(monthRecap(data, 'nope'), null);
  assert.equal(monthRecap({ ...data, settings: { modules: { meals: false } } }, '2026-11', 2).mealDays, null);
  assert.deepEqual(recapMonths(data, '2026-12-11', 2), ['2026-11']);
});
