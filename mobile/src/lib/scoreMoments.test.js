import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { scoreAt } from './bodyScores.js';
import { awayScore, scoreRises } from './scoreMoments.js';

const content = JSON.parse(readFileSync(new URL('../content.json', import.meta.url), 'utf8'));
const T = content.training;

const EX = [{ id: 1, name: 'Back Squat', equipment: 'Barbell' }, { id: 2, name: 'Bench Press', equipment: 'Barbell' }];
let nextId = 1;
const gym = (date, sets) => ({ id: nextId++, log_date: date, workout_type: 'gym', finished_at: 1, session_rpe: null, pain_note: null, sets });
const lift = (id, kg, reps = 1) => [{ id: nextId * 10, exercise_id: id, weight_kg: kg, reps }];
const person = (workouts) => ({ profile: { gender: 'male', date_of_birth: '1995-01-01' }, safety: {}, exercises: EX, body_logs: [{ log_date: '2026-09-01', weight_kg: 80 }], workouts, health_daily: {} });

test('score rises: a heavier squat raises Strength; a lighter one says nothing', () => {
  const first = gym('2026-11-20', [...lift(1, 120), ...lift(2, 100)]);
  const heavier = gym('2026-12-01', lift(1, 140));
  const d = person([first, heavier]);
  const r = scoreRises(d, heavier.id, T);
  assert.equal(r.length, 1);
  assert.equal(r[0].key, 'strength');
  assert.ok(r[0].to > r[0].from);
  const lighter = gym('2026-12-01', lift(1, 60));
  assert.deepEqual(scoreRises(person([first, lighter]), lighter.id, T), []);
});

test('score rises: a first score is not a rise, and a missing workout is empty', () => {
  const only = gym('2026-12-01', lift(1, 120));
  assert.deepEqual(scoreRises(person([only]), only.id, T), []);
  assert.deepEqual(scoreRises(person([]), 999, T), []);
  assert.deepEqual(scoreRises(null, 1, T), []);
});

test('away score: held while the window lasts, eases after 4 idle weeks, never a loss line', () => {
  const w = gym('2026-11-01', [...lift(1, 120), ...lift(2, 100)]);
  const d = person([w]);
  const held = awayScore(d, '2026-11-24', T);
  assert.equal(held.days, 23);
  assert.equal(held.key, 'strength');
  assert.equal(held.now, held.then);
  assert.equal(held.then, scoreAt('strength', d, '2026-11-01', T).value);
  // Strength reads 12 weeks of lifts, so 10 weeks away it still holds.
  assert.equal(awayScore(d, '2027-01-10', T).now, held.then);
  const long = awayScore(d, '2027-02-10', T); // 14 idle weeks
  assert.equal(long.key, 'strength');
  assert.ok(long.now < long.then && long.now > 0);
  assert.ok(long.then - long.now <= 2 * (14 - 4 + 1), 'at most 2 a week after 4 weeks');
});

test('away score: only days without a score; null when never trained or trained today', () => {
  const noScore = person([gym('2026-11-01', [])]);
  assert.deepEqual(awayScore(noScore, '2026-11-24', T), { days: 23, key: null, now: null, then: null });
  assert.equal(awayScore(person([]), '2026-11-24', T), null);
  assert.equal(awayScore(person([gym('2026-11-24', [])]), '2026-11-24', T), null);
});
