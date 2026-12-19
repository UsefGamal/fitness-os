import { test } from 'node:test';
import assert from 'node:assert/strict';

import { cardAction, cardFor, marksFor, pauseLink } from './workoutCard.js';

const base = { workoutId: 7, title: 'Full body A', exercise: 'Seated Cable Row', setNo: 2, setsPlanned: 3, weightKg: 50, reps: 10, done: 8, planned: 15, activeMs: 760000 };

test('cardFor: the exercise up next, its set and the sets so far', () => {
  const c = cardFor(base);
  assert.equal(c.exercise, 'Seated Cable Row');
  assert.equal(c.detail, 'Set 2 of 3 · 50 kg × 10');
  assert.equal(c.progress, 'Full body A · 8/15 sets');
  assert.equal(c.paused, false);
  assert.equal(c.activeMs, 760000);
});

test('cardFor: no workout, no card', () => {
  assert.equal(cardFor({ ...base, workoutId: 0 }), null);
  assert.equal(cardFor(), null);
});

test('cardFor: the key changes with what the card says, not with the clock', () => {
  const a = cardFor(base);
  assert.equal(cardFor({ ...base, activeMs: 999999 }).key, a.key);
  assert.notEqual(cardFor({ ...base, done: 9 }).key, a.key); // a set logged
  assert.notEqual(cardFor({ ...base, exercise: 'Bench Press' }).key, a.key); // another exercise
  assert.notEqual(cardFor({ ...base, paused: true }).key, a.key);
  assert.notEqual(cardFor({ ...base, weightKg: 52.5 }).key, a.key);
});

test('cardFor: every set done says so', () => {
  const c = cardFor({ ...base, done: 15, allDone: 'All sets done' });
  assert.equal(c.exercise, 'All sets done');
  assert.equal(c.detail, '');
  assert.equal(c.progress, 'Full body A · 15/15 sets');
});

test('cardFor: a timed hold shows its seconds, not a weight', () => {
  const c = cardFor({ ...base, exercise: 'Plank', timed: true, weightKg: 0, reps: 45 });
  assert.equal(c.detail, 'Set 2 of 3 · 45s');
});

test('cardFor: the load is left out until it is known', () => {
  const c = cardFor({ ...base, weightKg: 0, reps: 0, targetReps: '8-10' });
  assert.equal(c.detail, 'Set 2 of 3 · 8-10 reps');
});

const S = (workoutPaused, restPaused, restOn = true) => ({ workoutPaused, restPaused, restOn });

test('pauseLink: pausing the rest pauses the workout, resuming resumes it', () => {
  assert.equal(pauseLink(S(false, false), S(false, true)), 'pauseWorkout');
  assert.equal(pauseLink(S(true, true), S(true, false)), 'resumeWorkout');
});

test('pauseLink: pausing the workout pauses its rest, resuming resumes it', () => {
  assert.equal(pauseLink(S(false, false), S(true, false)), 'pauseRest');
  assert.equal(pauseLink(S(true, true), S(false, true)), 'resumeRest');
});

test('pauseLink: once both agree, nothing more happens (no loop)', () => {
  assert.equal(pauseLink(S(false, true), S(true, true)), null);
  assert.equal(pauseLink(S(true, false), S(false, false)), null);
});

test('pauseLink: no rest, or a rest starting or ending, changes nothing', () => {
  assert.equal(pauseLink(S(false, false, false), S(true, false, false)), null);
  assert.equal(pauseLink(S(true, false, false), S(true, false, true)), null);
  assert.equal(pauseLink(S(true, true, true), S(true, false, false)), null);
  assert.equal(pauseLink(null, S(true, false)), null);
});

test('cardAction: only a tap for the workout under way, at a sane time', () => {
  const now = 1_800_000_000_000;
  assert.deepEqual(cardAction({ w: 7, paused: true, at: now - 5000 }, 7, now), { workoutId: 7, paused: true, at: now - 5000 });
  assert.equal(cardAction({ w: 6, paused: true, at: now }, 7, now), null); // an old workout's card
  assert.equal(cardAction({ w: 7, paused: 'yes', at: now }, 7, now), null);
  assert.equal(cardAction({ w: 7, paused: true, at: now + 3_600_000 }, 7, now), null);
  assert.equal(cardAction({ w: 7, paused: true, at: now - 2 * 86_400_000 }, 7, now), null);
  assert.equal(cardAction(null, 7, now), null);
  assert.equal(cardAction({ w: 7, paused: false, at: now + 30_000 }, 7, now).at, now); // a clock a little ahead
});

test('cardFor: a finished exercise opened again shows no "Set 4 of 3"', () => {
  const c = cardFor({ ...base, setNo: 4, setsPlanned: 3 });
  assert.equal(c.detail, '');
});

test('the card carries the exercise photo, and drops it once every set is done', () => {
  const base = { workoutId: 3, title: 'Push A', exercise: 'Bench press', setNo: 1, setsPlanned: 3, planned: 9, photo: 'exercise-db/bench/0.jpg' };
  assert.equal(cardFor({ ...base, done: 2 }).photo, 'exercise-db/bench/0.jpg');
  assert.equal(cardFor({ ...base, done: 9, allDone: 'All done' }).photo, '');
  assert.equal(cardFor({ ...base, photo: undefined, done: 0 }).photo, '');
});

test('marksFor: a dot where each exercise ends, only when the sets add up', () => {
  assert.deepEqual(marksFor([3, 4, 3], 10), [3, 7]);
  assert.deepEqual(marksFor([4], 4), []);
  assert.deepEqual(marksFor([3, 4], 9), []);
  assert.deepEqual(marksFor([3, 0, 4], 7), [3]);
  assert.deepEqual(marksFor(undefined, 0), []);
  assert.deepEqual(cardFor({ workoutId: 1, planned: 7, exerciseSets: [3, 4] }).marks, [3]);
});
