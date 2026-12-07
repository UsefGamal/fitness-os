import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { addDays } from './dates.js';
import { BAND_MIN, bandsFor, bestEarned, earned, nextStep, rankFor, rankSeries, RANKS, storedRank, syncRanks } from './ranks.js';

const content = JSON.parse(readFileSync(new URL('../content.json', import.meta.url), 'utf8'));
const T = content.training;
const TODAY = '2026-12-07';
const pts = (values) => values.map((value, i) => ({ date: addDays(TODAY, -7 * (values.length - 1 - i)), value }));

test('band edges', () => {
  assert.equal(rankFor(0), 'E');
  assert.equal(rankFor(19), 'E');
  assert.equal(rankFor(19.9), 'E');
  assert.equal(rankFor(20), 'D');
  assert.equal(rankFor(39), 'D');
  assert.equal(rankFor(40), 'C');
  assert.equal(rankFor(59), 'C');
  assert.equal(rankFor(60), 'B');
  assert.equal(rankFor(74), 'B');
  assert.equal(rankFor(75), 'A');
  assert.equal(rankFor(89), 'A');
  assert.equal(rankFor(90), 'S');
  assert.equal(rankFor(100), 'S');
  assert.deepEqual(RANKS.map((l) => BAND_MIN[l]), [0, 20, 40, 60, 75, 90]);
});

test('no score, no letter: never an E for nothing', () => {
  assert.equal(rankFor(null), null);
  assert.equal(rankFor(undefined), null);
  assert.equal(rankFor(NaN), null);
  assert.equal(bestEarned(pts([null, null, null, null]), 'strength'), null);
  assert.equal(nextStep('strength', null, null), null);
  const { data, ups } = syncRanks({ settings: {} }, TODAY, T, { strength: pts([null, null, null]), stamina: [], mobility: [] });
  assert.deepEqual(ups, []);
  assert.equal(data.settings.ranks, undefined);
});

test('a letter needs 3 weekly points in a row (S needs 5)', () => {
  assert.equal(earned(pts([45, 45]), 'C'), null);
  assert.equal(earned(pts([45, 45, 45]), 'C'), TODAY);
  assert.equal(earned(pts([45, 30, 45, 45]), 'C'), null);
  assert.equal(earned(pts([45, 45, 45, 30]), 'C'), addDays(TODAY, -7));
  assert.equal(earned(pts([95, 95, 95, 95]), 'S'), null);
  assert.equal(earned(pts([95, 95, 95, 95, 95]), 'S'), TODAY);
  assert.deepEqual(bestEarned(pts([95, 95, 95, 95]), 'strength'), { letter: 'A', on: addDays(TODAY, -7) });
  assert.equal(earned(pts([45, 45, 45]), 'X'), null);
});

test('a one-week spike earns nothing', () => {
  const s = pts([30, 30, 30, 92, 30, 30]);
  assert.deepEqual(bestEarned(s, 'stamina'), { letter: 'D', on: addDays(TODAY, -21) });
  const { ups } = syncRanks({ settings: { ranks: { stamina: { letter: 'D', on: '2026-10-01' } } } }, TODAY, T, { strength: [], stamina: s, mobility: [] });
  assert.deepEqual(ups, []);
});

test('Mobility practice stops at B; Recovery has no rank', () => {
  assert.deepEqual(bandsFor('mobility'), ['E', 'D', 'C', 'B']);
  assert.deepEqual(bestEarned(pts([100, 100, 100, 100, 100]), 'mobility'), { letter: 'B', on: addDays(TODAY, -14) });
  assert.equal(storedRank({ settings: { ranks: { mobility: { letter: 'S', on: TODAY } } } }, 'mobility').letter, 'B');
  assert.equal(storedRank({ settings: { ranks: { recovery: { letter: 'A' } } } }, 'recovery'), null);
  assert.deepEqual(nextStep('mobility', 'B', 99), { kind: 'top' });
  assert.deepEqual(nextStep('mobility', null, 99), { kind: 'hold', min: 60, letter: 'B', weeks: 3 });
  const { data } = syncRanks({}, TODAY, T, { strength: [], stamina: [], mobility: pts([100, 100, 100]) });
  assert.deepEqual(Object.keys(data.settings.ranks), ['mobility']);
});

test('a rank never goes down', () => {
  const kept = { settings: { theme: 'dark', ranks: { strength: { letter: 'B', on: '2026-10-01' } } } };
  const low = { strength: pts([25, 25, 25, 25]), stamina: [], mobility: [] };
  const r = syncRanks(kept, TODAY, T, low);
  assert.equal(r.data, kept, 'same object when nothing rose');
  assert.deepEqual(r.ups, []);
  assert.equal(storedRank(r.data, 'strength').letter, 'B');
  // A higher one replaces it, and other settings stay.
  const up = syncRanks(kept, TODAY, T, { strength: pts([80, 80, 80]), stamina: [], mobility: [] });
  assert.deepEqual(up.ups, [{ key: 'strength', letter: 'A', on: TODAY }]);
  assert.equal(up.data.settings.theme, 'dark');
  assert.deepEqual(up.data.settings.ranks.strength, { letter: 'A', on: TODAY });
  // Junk in the key is ignored, not trusted.
  assert.equal(storedRank({ settings: { ranks: { strength: { letter: 'Z' } } } }, 'strength'), null);
  assert.equal(storedRank({ settings: { ranks: { strength: { letter: 'C', on: 5 } } } }, 'strength').on, null);
});

test('nextStep: gap, hold or top', () => {
  assert.deepEqual(nextStep('strength', 'C', 48), { kind: 'gap', n: 12, letter: 'B' });
  assert.deepEqual(nextStep('strength', 'C', 63), { kind: 'hold', min: 60, letter: 'B', weeks: 3 });
  assert.deepEqual(nextStep('strength', 'A', 91), { kind: 'hold', min: 90, letter: 'S', weeks: 5 });
  assert.deepEqual(nextStep('strength', 'S', 50), { kind: 'top' });
  assert.deepEqual(nextStep('stamina', null, 45), { kind: 'hold', min: 40, letter: 'C', weeks: 3 });
  // A kept letter above today's score: the next band is still the target.
  assert.deepEqual(nextStep('strength', 'B', 54), { kind: 'gap', n: 21, letter: 'A' });
});

test('rankSeries reads the real scores: 13 weekly points, three keys', () => {
  const EX = [{ id: 1, name: 'Back Squat', equipment: 'Barbell' }];
  const workouts = [];
  for (let i = 0; i < 40; i += 1) {
    const date = addDays(TODAY, -i * 3);
    workouts.push({ id: i + 1, log_date: date, workout_type: 'gym', finished_at: 1, sets: [1, 2, 3].map((n) => ({ id: (i + 1) * 10 + n, exercise_id: 1, weight_kg: 100, reps: 5 })) });
  }
  const data = { profile: { gender: 'male' }, safety: {}, exercises: EX, body_logs: [{ log_date: '2026-08-01', weight_kg: 80 }], workouts, health_daily: {} };
  const s = rankSeries(data, TODAY, T);
  assert.deepEqual(Object.keys(s), ['strength', 'stamina', 'mobility']);
  assert.equal(s.strength.length, 13);
  assert.equal(s.strength[12].date, TODAY);
  assert.ok(s.strength[12].value > 0);
  assert.equal(s.mobility[12].value, null, 'no stretch logs, no score');
  const { data: out, ups } = syncRanks(data, TODAY, T);
  assert.deepEqual(ups.map((u) => u.key), ['strength']);
  assert.equal(out.settings.ranks.strength.letter, rankFor(s.strength[12].value));
  // Run again: nothing new.
  assert.deepEqual(syncRanks(out, TODAY, T).ups, []);
});
