import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { addDays } from './dates.js';
import { bodyScores, ratioScore, scoreAt, scoresAt, SCORE_KEYS, TEST_SCORE, weeklyPoints, workoutIndex } from './bodyScores.js';
import { STANDARDS } from './strengthLevel.js';

const content = JSON.parse(readFileSync(new URL('../content.json', import.meta.url), 'utf8'));
const T = content.training;
const TODAY = '2026-12-07';

const EX = [
  { id: 1, name: 'Back Squat', equipment: 'Barbell' },
  { id: 2, name: 'Bench Press', equipment: 'Barbell' },
  { id: 3, name: 'Leg Press', equipment: 'Machine' },
  { id: 4, name: 'Easy Run', equipment: 'Bodyweight' },
];
let nextId = 1;
const gym = (date, sets, over = {}) => ({ id: nextId++, log_date: date, workout_type: 'gym', finished_at: 1, session_rpe: null, pain_note: null, sets, ...over });
const lift = (id, kg, reps = 5, n = 3) => Array.from({ length: n }, (_, i) => ({ id: nextId * 10 + i, exercise_id: id, weight_kg: kg, reps }));
const session = (date, type, over = {}) => ({ id: nextId++, log_date: date, workout_type: type, finished_at: 1, sets: [], duration_min: 30, notes: type, ...over });
const person = (over = {}) => ({ profile: { gender: 'male', date_of_birth: '1995-01-01' }, safety: {}, exercises: EX, body_logs: [{ log_date: '2026-09-01', weight_kg: 80 }], workouts: [], health_daily: {}, ...over });
/** Every `step` days back from `end`, `n` times. */
const days = (n, step = 3, end = TODAY) => Array.from({ length: n }, (_, i) => addDays(end, -i * step));

test('every score is null below its minimum, never 0', () => {
  const s = scoresAt(person(), TODAY, T);
  for (const k of SCORE_KEYS) {
    assert.equal(s[k].value, null, k);
    assert.ok(s[k].missing, k);
  }
  assert.equal(s.strength.missing, 'lift');
  assert.equal(s.stamina.missing, 'cardio');
  assert.equal(s.mobility.missing, 'history');
  assert.equal(s.recovery.missing, 'sessions');
  // Unfinished workouts don't count.
  const open = scoresAt(person({ workouts: [gym(TODAY, lift(1, 100), { finished_at: null })] }), TODAY, T);
  assert.equal(open.strength.value, null);
});

test('ratioScore maps the band edges', () => {
  const b = STANDARDS.male.squat; // 1.25, 1.5, 2.25, 2.75
  assert.equal(ratioScore(1.25, b), 20);
  assert.equal(ratioScore(1.5, b), 40);
  assert.equal(ratioScore(2.25, b), 60);
  assert.equal(ratioScore(2.5, b), 75);
  assert.equal(ratioScore(2.75, b), 90);
  assert.equal(Math.round(ratioScore(2.75 * 1.15, b)), 100);
  assert.equal(ratioScore(5, b), 100);
  assert.equal(ratioScore(0, b), null);
  assert.ok(Math.abs(ratioScore(0.625, b) - 10) < 1e-9);
});

test('strength is the mean of the lifts with data, over the heavier weigh-in', () => {
  // 80 kg: squat e1RM 120 (1.5 = 40), bench e1RM 100 (1.25 = 40).
  const d = person({ workouts: [gym('2026-12-01', [...lift(1, 120, 1), ...lift(2, 100, 1)])] });
  const s = scoreAt('strength', d, TODAY, T);
  assert.equal(s.value, 40);
  assert.deepEqual(s.basis.lifts, ['squat', 'bench']);
  // Missing sex or weigh-in says what to add.
  assert.equal(scoreAt('strength', { ...d, profile: {} }, TODAY, T).missing, 'sex');
  assert.equal(scoreAt('strength', { ...d, body_logs: [] }, TODAY, T).missing, 'weight');
  // A machine lift alone is no strength score.
  assert.equal(scoreAt('strength', person({ workouts: [gym('2026-12-01', lift(3, 200))] }), TODAY, T).value, null);
  // Older than 12 weeks: gone from the window (and long idle, so not held).
  assert.equal(scoresAt(person({ workouts: [gym('2026-01-01', lift(1, 120, 1))] }), TODAY, T).strength.value, null);
});

test('losing weight alone never raises strength', () => {
  const w = [gym('2026-12-01', lift(1, 120, 1))];
  const before = scoreAt('strength', person({ workouts: w }), TODAY, T).value;
  const after = scoreAt('strength', person({ workouts: w, body_logs: [{ log_date: '2026-09-01', weight_kg: 80 }, { log_date: '2026-12-05', weight_kg: 70 }] }), TODAY, T).value;
  assert.equal(after, before);
  // Gaining weight does lower it (the heavier weigh-in).
  const heavier = scoreAt('strength', person({ workouts: w, body_logs: [{ log_date: '2026-09-01', weight_kg: 80 }, { log_date: '2026-12-05', weight_kg: 90 }] }), TODAY, T).value;
  assert.ok(heavier < before);
});

test('strength falls back to the fitness test, and always does with weight hidden', () => {
  const tests = [{ date: '2026-11-20', results: { pushups: { value: 40, move: 'Push-up' }, squats: { value: 50, move: 'Bodyweight Squat' }, plank: { value: 120, move: 'Plank' } } }];
  const home = scoreAt('strength', person({ fitness_tests: tests }), TODAY, T);
  assert.equal(home.value, TEST_SCORE.strong);
  assert.equal(home.basis.kind, 'test');
  const hidden = person({ safety: { hide_weight: true }, fitness_tests: tests, workouts: [gym('2026-12-01', lift(1, 200, 1))] });
  assert.equal(scoreAt('strength', hidden, TODAY, T).basis.kind, 'test');
  assert.equal(scoreAt('strength', { ...hidden, fitness_tests: [] }, TODAY, T).missing, 'test');
  // A test after the date isn't seen on that date.
  assert.equal(scoreAt('strength', person({ fitness_tests: tests }), '2026-11-19', T).value, null);
});

test('same answers, different logs, different scores', () => {
  const a = person({ workouts: [...days(10, 3).map((d) => gym(d, lift(1, 100, 5))), ...days(10, 3).map((d) => session(addDays(d, -1), 'cardio', { duration_min: 40 }))] });
  const b = person({ workouts: [...days(10, 3).map((d) => gym(d, lift(1, 140, 5), { session_rpe: 9 })), ...days(3, 9).map((d) => session(addDays(d, -1), 'recovery'))] });
  const sa = scoresAt(a, TODAY, T);
  const sb = scoresAt(b, TODAY, T);
  assert.notEqual(sa.strength.value, sb.strength.value);
  assert.notEqual(sa.stamina.value, sb.stamina.value);
  assert.notEqual(sa.mobility.value, sb.mobility.value);
  assert.notEqual(sa.recovery.value, sb.recovery.value);
});

test('stamina: minutes, steady weeks, vigorous double, no watch rescaled', () => {
  // 2 cardio sessions of 75 min a week for 4 weeks: 150 min a week, all 4 weeks steady.
  const full = person({ workouts: days(9, 3).map((d) => session(d, 'cardio', { duration_min: 75 })) });
  const s = scoreAt('stamina', full, TODAY, T);
  assert.equal(s.value, 100);
  assert.equal(s.basis.watch, false);
  // Under three sessions and no watch: nothing.
  assert.equal(scoreAt('stamina', person({ workouts: [session(TODAY, 'cardio')] }), TODAY, T).value, null);
  // Running counts double.
  const walk = person({ workouts: days(3, 7).map((d) => session(d, 'cardio', { duration_min: 30, notes: 'Walk' })) });
  const run = person({ workouts: days(3, 7).map((d) => session(d, 'cardio', { duration_min: 30, notes: 'Easy Run' })) });
  assert.ok(scoreAt('stamina', run, TODAY, T).value > scoreAt('stamina', walk, TODAY, T).value);
  // Intervals count work time, doubled.
  const iv = person({ workouts: days(3, 7).map((d) => session(d, 'cardio', { intervals: { rounds: 10, work_s: 30 } })) });
  assert.equal(scoreAt('stamina', iv, TODAY, T).basis.parts[0].minutes, 8);
  // Timed run bouts in a gym session count.
  const bouts = person({ workouts: days(3, 7).map((d) => gym(d, [{ id: 1, exercise_id: 4, reps: 600, duration_s: 600, track: 'time', weight_kg: 0 }])) });
  assert.ok(scoreAt('stamina', bouts, TODAY, T).value > 0);
});

test('stamina: a worn watch alone is enough, and adds its part', () => {
  const daily = {};
  for (let i = 0; i < 28; i += 1) daily[addDays(TODAY, -i)] = { steps: 9000, active_kcal: 400, resting_hr: 60 };
  const s = scoreAt('stamina', person({ health_daily: daily }), TODAY, T);
  assert.equal(s.basis.watch, true);
  // Steps at the goal and resting HR at the median: the watch's 25 of 100.
  assert.equal(s.value, 25);
});

test('mobility practice needs 14 days and a stretch log', () => {
  const short = person({ workouts: [gym(addDays(TODAY, -5), []), session(TODAY, 'recovery')] });
  assert.equal(scoreAt('mobility', short, TODAY, T).missing, 'history');
  const noStretch = person({ workouts: [gym(addDays(TODAY, -20), [])] });
  assert.equal(scoreAt('mobility', noStretch, TODAY, T).missing, 'stretch');
  // 3 stretch days a week, a cool-down after every gym session: 100.
  const all = days(12, 2).flatMap((d, i) => (i % 2 ? [session(d, 'recovery')] : [gym(d, []), session(d, 'recovery')]));
  const s = scoreAt('mobility', person({ workouts: all }), TODAY, T);
  assert.equal(s.value, 100);
  // Gym with no cool-down: the 30 points drop.
  const some = [...days(12, 2).map((d) => gym(d, [])), ...days(12, 2).map((d) => session(addDays(d, -1), 'recovery'))];
  assert.equal(scoreAt('mobility', person({ workouts: some }), TODAY, T).value, 70);
});

test('recovery: needs 4 sessions over 2 weeks, works with no watch', () => {
  const few = person({ workouts: days(3, 1).map((d) => gym(d, [])) });
  assert.equal(scoreAt('recovery', few, TODAY, T).missing, 'sessions');
  const sameWeek = person({ workouts: days(4, 1).map((d) => gym(d, [])) });
  assert.equal(scoreAt('recovery', sameWeek, TODAY, T).missing, 'sessions');
  const ok = person({ workouts: days(6, 3).map((d) => gym(d, lift(1, 100), { session_rpe: 7 })) });
  const s = scoreAt('recovery', ok, TODAY, T);
  assert.ok(s.value > 0 && s.value <= 100);
  assert.equal(s.basis.watch, false);
  // Pain noted lowers it; hard effort lowers it.
  const pain = person({ workouts: ok.workouts.map((w, i) => (i ? w : { ...w, pain_note: 'knee' })) });
  assert.ok(scoreAt('recovery', pain, TODAY, T).value < s.value);
  const hard = person({ workouts: ok.workouts.map((w) => ({ ...w, session_rpe: 10 })) });
  assert.ok(scoreAt('recovery', hard, TODAY, T).value < s.value);
  // Short sleep with a watch lowers it.
  const daily = {};
  for (let i = 0; i < 14; i += 1) daily[addDays(TODAY, -i)] = { sleep_min: 300 };
  const tired = scoreAt('recovery', { ...ok, health_daily: daily }, TODAY, T);
  assert.equal(tired.basis.watch, true);
  assert.ok(tired.value < s.value);
});

test('recovery: light days on rest days add up to 10 points; a cool-down after the gym does not', () => {
  const base = days(6, 3).map((d) => gym(d, lift(1, 100), { session_rpe: 7 }));
  const part = (w) => scoreAt('recovery', person({ workouts: w }), TODAY, T).basis.parts.find((p) => p.key === 'light');
  assert.deepEqual([part(base).points, part(base).max], [0, 10]);
  const cooled = [...base, ...base.map((w) => session(w.log_date, 'recovery'))];
  assert.equal(part(cooled).days, 0);
  const padel = [...base, session(addDays(TODAY, -1), 'padel'), session(addDays(TODAY, -1), 'recovery')];
  assert.equal(part(padel).days, 0);
  const one = [...base, session(addDays(TODAY, -1), 'recovery')];
  assert.equal(part(one).points, 5);
  const two = [...one, session(addDays(TODAY, -8), 'recovery')];
  assert.equal(part(two).points, 10);
  const lots = [...two, session(addDays(TODAY, -2), 'recovery'), session(addDays(TODAY, -9), 'recovery')];
  assert.equal(part(lots).points, 10);
});

test('recovery: a deload week is not read as decline', () => {
  const weeks = Array.from({ length: 10 }, (_, i) => addDays(TODAY, -7 * (i + 1)));
  const w = weeks.flatMap((d) => [gym(d, lift(1, 100), { session_rpe: 7 }), gym(addDays(d, 2), lift(1, 100), { session_rpe: 7 })]);
  const block = (deload) => ({ program: { active_block: 'b', blocks: [{ id: 'b', deload_weeks: deload }] } });
  const flat = scoreAt('recovery', person({ workouts: w, ...block([]) }), TODAY, T).value;
  const rested = scoreAt('recovery', person({ workouts: w, ...block(['2026-11-15']) }), TODAY, T).value;
  assert.ok(rested > flat);
});

test('a break holds the score, then eases it at most 2 a week', () => {
  const w = [gym('2026-09-01', lift(1, 120, 1))];
  const d = person({ workouts: w });
  const start = scoreAt('strength', d, '2026-09-01', T).value;
  assert.equal(scoreAt('strength', d, '2026-09-20', T).value, start);
  // 13 weeks on: past the 12-week window, so held and eased.
  const later = scoreAt('strength', d, addDays('2026-09-01', 7 * 13), T);
  assert.equal(later.value, start - 2 * (13 - 3));
  assert.ok(later.basis.held);
});

test('bodyScores: compare 90 days back, or say when it can', () => {
  const recent = person({ workouts: days(8, 3).map((d) => gym(d, lift(1, 120, 1))) });
  const s = bodyScores(recent, TODAY, T);
  assert.equal(s.strength.then, null);
  assert.ok(s.strength.compareFrom > TODAY);
  const long = person({ workouts: days(40, 3).map((d, i) => gym(d, lift(1, 140 - i, 1))) });
  const l = bodyScores(long, TODAY, T);
  assert.ok(l.strength.then != null);
  assert.ok(l.strength.value > l.strength.then);
  assert.equal(l.strength.since, addDays(TODAY, -90));
  // Recovery has a 7-day average and no compare.
  assert.ok(l.recovery.avg7 != null);
  assert.equal(l.recovery.then, undefined);
  // No data: nothing at all.
  const empty = bodyScores(person(), TODAY, T);
  for (const k of SCORE_KEYS) assert.equal(empty[k].value, null);
});

test('Cairo and UTC give the same scores', () => {
  const d = person({ workouts: [...days(30, 3).map((x) => gym(x, lift(1, 120, 3), { session_rpe: 7 })), ...days(10, 5).map((x) => session(x, 'recovery'))] });
  const before = process.env.TZ;
  process.env.TZ = 'UTC';
  const utc = JSON.stringify(bodyScores(d, TODAY, T));
  process.env.TZ = 'Africa/Cairo';
  const cairo = JSON.stringify(bodyScores(d, TODAY, T));
  process.env.TZ = before;
  assert.equal(cairo, utc);
});

test('52 points (13 weeks x 4 scores) in under 150 ms on a big log', () => {
  // About three years of training: 450 sessions, 30 sets each.
  const workouts = days(450, 2).map((x) => gym(x, [...lift(1, 120, 5, 10), ...lift(2, 90, 5, 10), ...lift(3, 200, 10, 10)], { session_rpe: 7 }));
  const d = person({ workouts });
  workoutIndex(d.workouts);
  weeklyPoints(d, TODAY, T); // warm up the JIT
  const t0 = performance.now();
  weeklyPoints(d, TODAY, T);
  const ms = performance.now() - t0;
  // 150 ms: CI runs this under coverage on a shared runner (seen 20-50 ms);
  // a quadratic slip would take seconds, so this still catches it.
  assert.ok(ms < 150, `${ms.toFixed(1)} ms`);
});
