import assert from 'node:assert/strict';
import { test } from 'node:test';

import { cardFor } from './workoutCard.js';
import {
  elapsedMs, minutesOf, newSession, nextItem, nextRested, openRoute, restAfter, restoreSession, sessionCardInput, setPaused, STALE_MS, toggleItem,
} from './liveSession.js';

const T0 = 1_766_000_000_000;
const groups = [['Warm-up', ['5 min walk']], ['Exercises', ['Push-up · 12-20', 'Squat · 15']], ['Empty', []]];
const words = { allDone: 'All done', steps: (d, o) => `${d} of ${o} done`, planned: (n) => `${n} min planned` };
const home = () => newSession({ type: 'home', label: 'Upper A', groups, rest: { 'Push-up · 12-20': 60, 'Squat · 15': 45, 'not a line': 60, '5 min walk': 0 }, plannedMin: 40, now: T0 });

test('a new session keeps its lines under their headings, drops empty ones', () => {
  const s = home();
  assert.equal(s.id, T0);
  assert.deepEqual(s.items, ['5 min walk', 'Push-up · 12-20', 'Squat · 15']);
  assert.deepEqual(s.groups.map(([g]) => g), ['Warm-up', 'Exercises']);
  assert.deepEqual(s.rest, { 'Push-up · 12-20': 60, 'Squat · 15': 45 });
});

test('the clock leaves pauses out, and one pause at a time', () => {
  let s = home();
  assert.equal(elapsedMs(s, T0 + 60_000), 60_000);
  s = setPaused(s, true, T0 + 60_000);
  assert.equal(setPaused(s, true, T0 + 70_000), s);
  assert.equal(elapsedMs(s, T0 + 600_000), 60_000);
  s = setPaused(s, false, T0 + 120_000);
  assert.equal(elapsedMs(s, T0 + 180_000), 120_000);
  assert.equal(minutesOf(s, T0 + 180_000), 2);
  assert.equal(minutesOf(newSession({ type: 'padel', label: 'Padel', now: T0 }), T0 + 5000), 1);
});

test('ticks, the next line and the rest after an exercise', () => {
  let s = home();
  assert.equal(nextItem(s), '5 min walk');
  s = toggleItem(s, '5 min walk');
  assert.equal(restAfter(s, '5 min walk'), 0, 'no rest after the warm-up');
  s = toggleItem(s, 'Push-up · 12-20');
  assert.equal(restAfter(s, 'Push-up · 12-20'), 60);
  assert.equal(nextRested(s), 'Squat · 15');
  assert.equal(restAfter(setPaused(s, true, T0 + 1), 'Push-up · 12-20'), 0, 'no rest while paused');
  s = toggleItem(s, 'Squat · 15');
  assert.equal(restAfter(s, 'Squat · 15'), 0, 'no rest after the last one');
  assert.equal(nextItem(s), '');
  assert.equal(toggleItem(s, 'nope'), s);
  assert.deepEqual(toggleItem(s, 'Squat · 15').ticked, ['5 min walk', 'Push-up · 12-20']);
});

test('the shade card: next line, steps as the bar, the session under it', () => {
  let s = toggleItem(home(), '5 min walk');
  let c = cardFor(sessionCardInput(s, words, T0 + 90_000));
  assert.equal(c.workoutId, T0);
  assert.equal(c.exercise, 'Push-up · 12-20');
  assert.equal(c.detail, '1 of 3 done');
  assert.equal(c.progress, 'Upper A');
  assert.deepEqual([c.done, c.planned, c.activeMs, c.paused], [1, 3, 90_000, false]);
  s = toggleItem(toggleItem(s, 'Push-up · 12-20'), 'Squat · 15');
  c = cardFor(sessionCardInput(setPaused(s, true, T0 + 100_000), words, T0 + 200_000));
  assert.equal(c.exercise, 'All done');
  assert.equal(c.paused, true);
  assert.equal(c.activeMs, 100_000);
  const padel = cardFor(sessionCardInput(newSession({ type: 'padel', label: 'Padel', plannedMin: 90, now: T0 }), words, T0));
  assert.deepEqual([padel.exercise, padel.detail, padel.planned], ['Padel', '90 min planned', 0]);
  assert.equal(sessionCardInput(null, words), null);
});

test('restore: kept sessions come back, broken or old ones do not', () => {
  const s = toggleItem(setPaused(home(), true, T0 + 5000), 'Squat · 15');
  const back = restoreSession(JSON.parse(JSON.stringify(s)), T0 + 60_000);
  assert.deepEqual(back, s);
  assert.equal(restoreSession(s, T0 + STALE_MS + 1), null);
  assert.equal(restoreSession({ ...s, type: 'gym' }, T0), null);
  assert.equal(restoreSession({ ...s, id: 0 }, T0), null);
  assert.equal(restoreSession('x', T0), null);
  assert.deepEqual(restoreSession({ ...s, ticked: ['gone', 'Squat · 15'] }, T0).ticked, ['Squat · 15']);
});

test('the shade Open goes to the timed session when no gym workout runs', () => {
  const s = home();
  assert.equal(openRoute('/workout', s, false), '/session/home');
  assert.equal(openRoute('/workout', s, true), '/workout');
  assert.equal(openRoute('/meals', s, false), '/meals');
  assert.equal(openRoute('/workout', null, false), '/workout');
  assert.equal(openRoute(null, s, false), null);
});
