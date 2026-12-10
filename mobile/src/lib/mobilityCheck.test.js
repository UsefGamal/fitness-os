// Mobility check (red-team 3c): saved with the fitness test, measured in the
// Mobility score, and lifting the Mobility rank cap above B.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { addDays } from './dates.js';
import { scoreAt } from './bodyScores.js';
import { cleanTests, hasMobilityCheck, latestMobility, saveTest, testItems } from './fitnessTest.js';
import { bandsFor, capOf, rankSeries, storedRank } from './ranks.js';

const content = JSON.parse(readFileSync(new URL('../content.json', import.meta.url), 'utf8'));
const T = content.training;
const FT = T.fitness_test;
const M = FT.mobility;
const TODAY = '2026-12-07';
const check = (date, toe, squat, shoulder) => ({ date, results: { toe_touch: { value: toe }, deep_squat: { value: squat }, shoulder_reach: { value: shoulder } } });

test('three moves, each with three answers, levels 0-2', () => {
  assert.deepEqual(M.map((m) => m.key), ['toe_touch', 'deep_squat', 'shoulder_reach']);
  for (const m of M) {
    assert.equal(m.choices.length, 3);
    assert.equal(m.max, 2);
    assert.equal(m.moves.length, 1);
  }
});

test('saving and importing keep a level only from 0 to 2', () => {
  const d = saveTest({}, TODAY, { toe_touch: { value: 1 }, deep_squat: { value: 7 } }, testItems(FT));
  assert.deepEqual(d.fitness_tests[0].results, { toe_touch: { value: 1, move: 'Toe touch' } });
  const imported = cleanTests([{ date: TODAY, results: { shoulder_reach: { value: 9000 }, toe_touch: { value: 2 } } }], testItems(FT));
  assert.deepEqual(Object.keys(imported[0].results), ['toe_touch']);
});

test('the latest check in 12 weeks counts; weakest areas first', () => {
  const data = { fitness_tests: [check('2026-10-01', 2, 2, 2), check('2026-11-20', 2, 1, 0)] };
  const c = latestMobility(data, TODAY, M);
  assert.equal(c.date, '2026-11-20');
  assert.equal(c.share, 0.5);
  assert.deepEqual(c.weak.map((x) => x.key), ['shoulder_reach', 'deep_squat']);
  assert.equal(latestMobility(data, addDays('2026-11-20', 84), M), null, '12 weeks later it no longer counts');
  assert.equal(latestMobility({ fitness_tests: [{ date: TODAY, results: { pushups: { value: 20, move: 'Push-up' } } }] }, TODAY, M), null);
});

test('a check gives a Mobility score with no stretch logs; full range beats none', () => {
  const none = scoreAt('mobility', { workouts: [], fitness_tests: [] }, TODAY, T);
  assert.equal(none.value, null);
  const tight = scoreAt('mobility', { workouts: [], fitness_tests: [check(TODAY, 0, 0, 0)] }, TODAY, T);
  const loose = scoreAt('mobility', { workouts: [], fitness_tests: [check(TODAY, 2, 2, 2)] }, TODAY, T);
  assert.equal(tight.basis.measured, true);
  assert.ok(loose.value > tight.value);
  assert.deepEqual(loose.basis.parts.map((p) => p.key), ['stretch', 'check']);
});

test('a mobility-only test does not hide the strength fitness test', () => {
  const data = { profile: { gender: 'male', date_of_birth: '1995-01-01' }, workouts: [], fitness_tests: [{ date: '2026-12-01', results: { pushups: { value: 30, move: 'Push-up' } } }, check(TODAY, 1, 1, 1)] };
  assert.equal(scoreAt('strength', data, TODAY, T).basis?.kind, 'test');
});

test('the Mobility rank stops at B until a check is saved, then reaches S', () => {
  const ranks = { settings: { ranks: { mobility: { letter: 'A', on: TODAY } } } };
  assert.equal(capOf('mobility', ranks, T), 'B');
  assert.equal(storedRank(ranks, 'mobility', T).letter, 'B');
  const checked = { ...ranks, fitness_tests: [check(TODAY, 2, 2, 2)] };
  assert.equal(hasMobilityCheck(checked, M), true);
  assert.equal(capOf('mobility', checked, T), 'S');
  assert.equal(storedRank(checked, 'mobility', T).letter, 'A');
  assert.deepEqual(bandsFor('mobility', checked, T), ['E', 'D', 'C', 'B', 'A', 'S']);
  assert.equal(capOf('strength', null, T), 'S');
});

test('weeks without a check in range count as practice only (at most 74) for ranks', () => {
  const days = Array.from({ length: 28 }, (_, i) => addDays(TODAY, -i));
  const workouts = days.map((d, i) => ({ id: i + 1, log_date: d, workout_type: 'recovery', finished_at: 1, sets: [] }));
  const s = rankSeries({ workouts, fitness_tests: [] }, TODAY, T, 2);
  assert.ok(s.mobility.every((p) => p.value <= 74));
  const measured = rankSeries({ workouts, fitness_tests: [check(TODAY, 2, 2, 2)] }, TODAY, T, 1);
  assert.equal(measured.mobility[0].value, 100);
});

test('a mobility check later the same day joins the morning test; it does not reset when the next test is due', async () => {
  const { nextDue } = await import('./fitnessTest.js');
  let d = saveTest({}, TODAY, { pushups: { value: 20, move: 'Push-up' } }, testItems(FT));
  d = saveTest(d, TODAY, { toe_touch: { value: 2 } }, testItems(FT));
  assert.deepEqual(Object.keys(d.fitness_tests[0].results).sort(), ['pushups', 'toe_touch']);
  const only = saveTest({ fitness_tests: [{ date: '2026-11-01', results: { pushups: { value: 20, move: 'Push-up' } } }] }, TODAY, { toe_touch: { value: 2 } }, testItems(FT));
  assert.equal(nextDue(only, TODAY, FT.every_days, FT.items).last, '2026-11-01');
});

test('a held Mobility score is not measured once its check has run out', () => {
  const workouts = Array.from({ length: 28 }, (_, i) => ({ id: i + 1, log_date: addDays('2026-08-01', -i), workout_type: 'recovery', finished_at: 1, sets: [] }));
  const s = scoreAt('mobility', { workouts, fitness_tests: [check('2026-07-25', 2, 2, 2)] }, '2026-11-01', T);
  if (s.basis?.held) assert.equal(s.basis.measured, false);
});
