// Recovery session built from the week (recoverySession.js).
import assert from 'node:assert/strict';
import test from 'node:test';

import { emptyData, logSession } from './data.js';
import { recoveryLengths, recoveryPlan, topGroups, weekMuscles } from './recoverySession.js';
import { content } from './testContent.js';

const T = content.training;
const R = T.recovery;
const names = (lines) => lines.map((l) => l.split(',')[0]);
const log = (d, date, fields) => logSession(d, { date, ...fields });

test('three lengths, shortest first, and the default is one of them', () => {
  assert.deepEqual(recoveryLengths(R), [10, 20, 35]);
  assert.ok(recoveryLengths(R).includes(R.default));
});

test('each length lands near its minutes, and longer means more', () => {
  let last = 0;
  for (const len of recoveryLengths(R)) {
    const { lines, minutes } = recoveryPlan(R, T.cooldown, { main: [], helpers: [] }, len);
    assert.ok(Math.abs(minutes - len) <= 3, `${len} min plays ${minutes}`);
    assert.ok(lines.length > last);
    last = lines.length;
  }
});

test('walk first, breathing last, rolling only in the long one', () => {
  const short = recoveryPlan(R, T.cooldown, { main: [], helpers: [] }, 10).lines;
  const long = recoveryPlan(R, T.cooldown, { main: [], helpers: [] }, 35).lines;
  assert.match(short[0], /^Easy walk/);
  assert.match(short.at(-1), /^Slow breathing/);
  assert.ok(!short.some((l) => /Foam roll/.test(l)));
  assert.ok(long.some((l) => /Foam roll/.test(l)));
});

test('the week worked legs hardest: leg stretches come in, an all-over week does not need them', () => {
  let d = emptyData(content);
  d = log(d, '2026-12-08', { type: 'padel', durationMin: 90 });
  d = log(d, '2026-12-09', { type: 'padel', durationMin: 60 });
  const week = weekMuscles(d.workouts, d.exercises, T, '2026-12-10');
  assert.deepEqual(topGroups(week), ['Legs']);
  const lines = names(recoveryPlan(R, T.cooldown, week, 10).lines);
  for (const s of ['Wall Calf Stretch', 'Side-lying Quad Stretch', 'Figure-four Glute Stretch']) assert.ok(lines.includes(s), s);
});

test('only the last 7 days count, and nothing after today', () => {
  let d = emptyData(content);
  d = log(d, '2026-12-03', { type: 'padel', durationMin: 90 });
  d = log(d, '2026-12-11', { type: 'padel', durationMin: 90 });
  const week = weekMuscles(d.workouts, d.exercises, T, '2026-12-10');
  assert.deepEqual(week.main, []);
  assert.deepEqual(topGroups(week), []);
  d = log(d, '2026-12-04', { type: 'padel', durationMin: 90 });
  assert.ok(weekMuscles(d.workouts, d.exercises, T, '2026-12-10').main.length > 0);
});

test('a recovery session does not count as hard work', () => {
  const d = log(emptyData(content), '2026-12-09', { type: 'recovery', durationMin: 20 });
  assert.deepEqual(weekMuscles(d.workouts, d.exercises, T, '2026-12-10').main, []);
});

test('an unknown length falls back to the default', () => {
  const none = { main: [], helpers: [] };
  assert.deepEqual(recoveryPlan(R, T.cooldown, none, 99), recoveryPlan(R, T.cooldown, none, R.default));
});
