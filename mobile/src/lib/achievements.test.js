import assert from 'node:assert/strict';
import test from 'node:test';

import { badges, countPrs, fullMealWeeks, liftRatios, newBadges, recordBadges } from './achievements.js';

const exercises = [{ id: 1, name: 'Bench', muscle_group: 'Chest' }];
const w = (id, log_date, weight) => ({ id, log_date, workout_type: 'gym', sets: [{ id, exercise_id: 1, weight_kg: weight, reps: 5 }] });

test('a set that beats every earlier one counts as a PR', () => {
  const data = { exercises, workouts: [w(1, '2026-10-01', 60), w(2, '2026-10-08', 65), w(3, '2026-10-15', 62), w(4, '2026-10-22', 70)], body_logs: [] };
  assert.equal(countPrs(data), 2);
});

test('badges are earned from the data and recorded once', () => {
  const data = { exercises, workouts: [w(1, '2026-10-01', 60), w(2, '2026-10-08', 65)], body_logs: [] };
  const all = badges(data, '2026-11-04');
  assert.equal(all.find((b) => b.id === 'first').earned, true);
  assert.equal(all.find((b) => b.id === 'pr1').earned, true);
  assert.equal(all.find((b) => b.id === 'w10').fraction, 0.2);
  const fresh = newBadges(data, '2026-11-04').map((b) => b.id);
  assert.ok(fresh.includes('first'));
  const kept = recordBadges(data, fresh, '2026-11-04');
  assert.deepEqual(newBadges(kept, '2026-11-04'), []);
  assert.equal(badges(kept, '2026-11-04').find((b) => b.id === 'first').date, '2026-11-04');
});

test('bodyweight lifts, weight and waist drops, full meal weeks', () => {
  const data = {
    exercises: [{ id: 1, name: 'Barbell Bench Press', muscle_group: 'Chest' }, { id: 2, name: 'Bulgarian Split Squat', muscle_group: 'Legs' }, { id: 3, name: 'Barbell Squat', muscle_group: 'Legs' }],
    workouts: [{ id: 1, log_date: '2026-10-01', workout_type: 'gym', sets: [{ id: 1, exercise_id: 1, weight_kg: 80, reps: 1 }, { id: 2, exercise_id: 2, weight_kg: 200, reps: 1 }, { id: 3, exercise_id: 3, weight_kg: 100, reps: 1 }] }],
    body_logs: [{ log_date: '2026-09-01', weight_kg: 86, waist_cm: 95 }, { log_date: '2026-10-01', weight_kg: 80, waist_cm: 91 }],
    meal_logs: [],
  };
  // Against the heavier of the first (86) and latest (80) weigh-in, so the
  // cut alone doesn't turn an 80 kg bench into a bodyweight bench.
  assert.deepEqual(liftRatios(data), { bench: 0.93, squat: 1.16, deadlift: 0 });
  const b = Object.fromEntries(badges(data, '2026-11-04').map((x) => [x.id, x]));
  assert.equal(b.bench1.earned, false);
  assert.equal(b.squat15.earned, false);
  assert.equal(b.lost5, undefined, 'the 5 kg badge is retired');
  assert.equal(b.waist5, undefined, 'Belt notch is retired (T-45)');
  // Getting stronger still counts: a heavier bench earns it.
  const stronger = { ...data, workouts: [{ ...data.workouts[0], sets: [{ id: 1, exercise_id: 1, weight_kg: 86, reps: 1 }] }] };
  assert.equal(liftRatios(stronger).bench, 1);
  const meals = [];
  for (let d = 1; d <= 7; d += 1) for (const slot of ['a', 'b', 'c', 'd', 'e']) meals.push({ log_date: `2026-11-0${d}`, meal_slot: slot, completed: true });
  assert.equal(fullMealWeeks({ meal_logs: meals }), 1);
  // All days but one is enough, like the streak.
  assert.equal(fullMealWeeks({ meal_logs: meals.slice(1) }), 1);
  assert.equal(fullMealWeeks({ meal_logs: meals.slice(6) }), 0);
});

// REW-1
test('the 5 kg badge is retired; "On the scale" is gone', () => {
  const body = { exercises, workouts: [], meal_logs: [], body_logs: [{ log_date: '2026-09-01', weight_kg: 86, waist_cm: 95 }, { log_date: '2026-10-01', weight_kg: 80, waist_cm: 91 }] };
  const ids = (direction) => badges({ ...body, goals: [{ id: 'g1', set_on: '2026-09-01', direction, ended_on: null }] }, '2026-11-04').map((b) => b.id);
  for (const direction of ['lose', 'gain', 'recomp', 'maintain']) assert.ok(!ids(direction).includes('lost5'), direction);
  // Someone who earned it before keeps it.
  const had = { ...body, goals: [{ id: 'g1', set_on: '2026-09-01', direction: 'lose', ended_on: null }], achievements: { lost5: '2026-10-01' } };
  assert.equal(badges(had, '2026-11-04').find((b) => b.id === 'lost5').date, '2026-10-01');
  assert.equal(newBadges({ ...had, achievements: {} }, '2026-11-04').some((b) => b.id === 'lost5'), false);
  assert.ok(!ids('recomp').includes('waist5'), 'Belt notch is retired (T-45)');
  // T-45: someone who earned Belt notch keeps it, byte for byte.
  const notch = { ...body, achievements: { waist5: '2026-10-01', first: '2026-09-02' } };
  const before = JSON.stringify(notch);
  assert.equal(badges(notch, '2026-11-04').find((b) => b.id === 'waist5').date, '2026-10-01');
  assert.equal(newBadges(notch, '2026-11-04').some((b) => b.id === 'waist5'), false);
  assert.equal(JSON.stringify(notch), before);
  // Recording new badges keeps the old ones, byte for byte.
  const old = { ...notch, achievements: { waist5: '2026-10-01', lost5: '2026-09-20' } };
  const after = recordBadges(old, newBadges(old, '2026-11-04').map((b) => b.id), '2026-11-04');
  assert.equal(after.achievements.waist5, '2026-10-01');
  assert.equal(after.achievements.lost5, '2026-09-20');
  assert.ok(JSON.stringify(after.achievements).startsWith(JSON.stringify(old.achievements).slice(0, -1)));
  assert.ok(!ids('lose').includes('weigh30'));
  assert.equal(badges(body, '2026-11-04').find((b) => b.id === 'meals7').label, 'Every meal ticked');
  // A badge recorded before stays in the data; it is just not shown.
  const kept = { ...body, achievements: { weigh30: '2026-10-01' } };
  assert.equal(newBadges(kept, '2026-11-04').some((b) => b.id === 'weigh30'), false);
  assert.equal(kept.achievements.weigh30, '2026-10-01');
});
