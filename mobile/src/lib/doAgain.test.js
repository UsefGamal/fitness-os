import assert from 'node:assert/strict';
import test from 'node:test';

import { againKey, againPath, againSwaps, lastAgain } from './doAgain.js';

const training = { program: [{ key: 'upper_a', label: 'Upper A' }, { key: 'lower_a', label: 'Lower A' }] };
const w = (over) => ({ id: 7, workout_type: 'gym', finished_at: '2026-11-01T08:00:00Z', session_key: 'upper_a', ...over });

test('a finished gym session still in the plan can be done again', () => {
  assert.equal(againKey(w(), training), 'upper_a');
  assert.equal(againPath(w(), training), '/workout?session=upper_a&again=7');
});

test('not offered for running, other types, or sessions gone from the plan', () => {
  assert.equal(againKey(w({ finished_at: null }), training), null);
  assert.equal(againKey(w({ workout_type: 'intervals' }), training), null);
  assert.equal(againKey(w({ session_key: 'push_b' }), training), null);
  assert.equal(againKey(w({ session_key: null }), training), null);
  assert.equal(againPath(null, training), null);
});

test('swaps come along only when safe and they were really done', () => {
  const day = { key: 'upper_a', exercises: [{ name: 'Bench Press' }, { name: 'Row' }] };
  const past = { session_key: 'upper_a', tweaks: { swaps: { 0: 'Dumbbell Press', 1: '', 5: 'Leg Press', x: 'Bad' } } };
  const doneNames = new Set(['Dumbbell Press', 'Leg Press']);
  assert.deepEqual(againSwaps(past, day, { doneNames }), { 0: 'Dumbbell Press' });
  assert.deepEqual(againSwaps(past, day), {}, 'not logged that time');
  assert.deepEqual(againSwaps(past, day, { doneNames, unsafe: (n) => n === 'Dumbbell Press' }), {}, 'safety check wins');
  assert.deepEqual(againSwaps({ ...past, session_key: 'lower_a' }, day, { doneNames }), {}, 'another session');
  assert.deepEqual(againSwaps({}, day), {});
});

test('the Start menu offers the latest finished session again', () => {
  const list = [w({ id: 1, log_date: '2026-11-01' }), w({ id: 2, log_date: '2026-11-03', session_key: 'lower_a' }), w({ id: 3, log_date: '2026-11-04', finished_at: null })];
  assert.deepEqual(lastAgain(list, training), { path: '/workout?session=lower_a&again=2', label: 'Lower A' });
  assert.equal(lastAgain([w({ workout_type: 'cardio' })], training), null);
  assert.equal(lastAgain([], training), null);
  assert.equal(lastAgain(list, training, { exclude: 'lower_a' }), null);
  assert.equal(lastAgain(list, training, { today: '2026-11-02' }).label, 'Upper A');
});
