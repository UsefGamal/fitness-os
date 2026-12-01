import assert from 'node:assert/strict';
import test from 'node:test';

import { emptyData, setWaterGoal } from './data.js';
import { addHabit, habitChoices, habitDone, habitWeek, homeHabit, MAX_HABITS, missNote, pickedHabits, removeHabit, trainingHabit } from './habits.js';
import { toggleDaily, totalPoints } from './quests.js';
import { content } from './testContent.js';

const Q = content.quests;
const base = () => emptyData(content);
// 2026-11-29 is a Sunday: the week runs Sun 29 Nov to Sat 5 Dec.
const SUN = '2026-11-29';

test('up to three habits, no repeats, unknown keys ignored', () => {
  let d = base();
  d = addHabit(d, 'mobility', 'after_workout', SUN);
  d = addHabit(d, 'mobility', 'evening', SUN);
  d = addHabit(d, 'first_5kg', 'evening', SUN);
  d = addHabit(d, 'extra_walk', 'nonsense', SUN);
  d = addHabit(d, 'sleep', 'morning', SUN);
  d = addHabit(d, 'meal_prep', 'evening', SUN);
  const picked = pickedHabits(d);
  assert.equal(picked.length, MAX_HABITS);
  assert.deepEqual(picked.map((h) => h.key), ['mobility', 'extra_walk', 'sleep']);
  assert.equal(picked[1].anchor, 'after_dinner', 'a bad anchor falls back to the habit default');
  assert.ok(!habitChoices(d).includes('mobility'));
  d = removeHabit(d, 'extra_walk');
  assert.deepEqual(pickedHabits(d).map((h) => h.key), ['mobility', 'sleep']);
});

test('a broken settings value reads as no habits', () => {
  const d = base();
  d.settings = { ...d.settings, habits: 'oops' };
  assert.deepEqual(pickedHabits(d), []);
  d.settings.habits = [null, { key: 7 }, { key: 'mobility' }, { key: 'mobility' }];
  assert.deepEqual(pickedHabits(d).map((h) => h.key), ['mobility']);
});

test('a habit tick is the Quest tick, so it keeps its points', () => {
  let d = addHabit(base(), 'mobility', 'after_workout', SUN);
  d = toggleDaily(d, SUN, 'mobility', Q);
  assert.ok(habitDone(d, 'mobility', SUN));
  assert.equal(totalPoints(d), 5);
  d = removeHabit(d, 'mobility');
  assert.equal(totalPoints(d), 5, 'stopping a habit keeps what it earned');
});

test('water ticks itself once the log reaches the goal', () => {
  let d = setWaterGoal(base(), 2000);
  d.hydration_logs = [{ id: 1, log_date: SUN, ml: 1500 }];
  assert.ok(!habitDone(d, 'hydration', SUN));
  d.hydration_logs.push({ id: 2, log_date: SUN, ml: 500 });
  assert.ok(habitDone(d, 'hydration', SUN));
});

test('the week counts done days against all days but one', () => {
  let d = addHabit(base(), 'mobility', 'after_workout', '2026-11-20');
  for (const day of ['2026-11-29', '2026-11-30', '2026-12-02']) d = toggleDaily(d, day, 'mobility', Q);
  const w = habitWeek(d, pickedHabits(d)[0], '2026-12-02');
  assert.equal(w.done, 3);
  assert.equal(w.need, 6);
  assert.deepEqual(w.days, [true, true, false, true, null, null, null]);
});

test('a habit picked mid-week only asks for the days left', () => {
  const d = addHabit(base(), 'mobility', 'after_workout', '2026-12-02');
  const w = habitWeek(d, pickedHabits(d)[0], '2026-12-02');
  assert.equal(w.need, 3, 'Wed to Sat is 4 days, less the free one');
  assert.deepEqual(w.days.slice(0, 3), [null, null, null]);
});

test('a miss says get back on it; two in a row says start again; never on a new habit', () => {
  let d = addHabit(base(), 'mobility', 'after_workout', '2026-11-25');
  const h = () => pickedHabits(d)[0];
  d = toggleDaily(d, '2026-11-29', 'mobility', Q);
  assert.equal(missNote(d, h(), '2026-11-30'), null, 'done yesterday');
  assert.equal(missNote(d, h(), '2026-12-01'), 'yesterday');
  assert.equal(missNote(d, h(), '2026-12-02'), 'again');
  d = toggleDaily(d, '2026-12-02', 'mobility', Q);
  assert.equal(missNote(d, h(), '2026-12-02'), null, 'done today');
  const fresh = addHabit(base(), 'sleep', 'morning', '2026-12-02');
  assert.equal(missNote(fresh, pickedHabits(fresh)[0], '2026-12-02'), null);
});

test('Home shows the first habit not done today', () => {
  let d = addHabit(base(), 'mobility', 'after_workout', SUN);
  d = addHabit(d, 'sleep', 'morning', SUN);
  assert.equal(homeHabit(d, SUN).key, 'mobility');
  d = toggleDaily(d, SUN, 'mobility', Q);
  assert.equal(homeHabit(d, SUN).key, 'sleep');
  d = toggleDaily(d, SUN, 'sleep', Q);
  assert.equal(homeHabit(d, SUN), null);
  assert.equal(homeHabit(base(), SUN), null);
});

test('training ticks itself from a finished session and counts the week', () => {
  const d = base();
  d.workouts = [
    { id: 1, log_date: SUN, workout_type: 'gym', finished_at: `${SUN}T08:00:00`, sets: [] },
    { id: 2, log_date: '2026-11-30', workout_type: 'gym', finished_at: null, sets: [] },
  ];
  const sun = trainingHabit(d, SUN, null);
  assert.ok(sun.doneToday);
  const mon = trainingHabit(d, '2026-11-30', null);
  assert.ok(!mon.doneToday, 'a session still running is not done');
  assert.equal(typeof mon.weeks, 'number');
  assert.ok(mon.done >= 1);
});
