import assert from 'node:assert/strict';
import test from 'node:test';

import * as D from './data.js';
import { clearHealthDeletes, healthRecordId, healthTitle, healthWorkouts, mergeWeighIns, pendingHealthDeletes, RECORD_GEN, recordKeyFor } from './health.js';
import { content } from './testContent.js';

const at = (iso, h) => new Date(`${iso}T${String(h).padStart(2, '0')}:00:00`).getTime();

test('weigh-ins fill dates the app has none for, last reading of the day wins', () => {
  let data = D.logBody(D.emptyData(content), { log_date: '2026-11-02', weight_kg: 90 });
  const r = mergeWeighIns(data, [
    { time: at('2026-11-01', 7), kg: 91.24 },
    { time: at('2026-11-01', 21), kg: 91.66 },
    { time: at('2026-11-02', 7), kg: 89 }, // the app's own entry wins
    { time: at('2026-11-03', 7), kg: 5 }, // nonsense reading
  ]);
  data = r.data;
  assert.equal(r.added, 1);
  assert.deepEqual(data.body_logs.map((b) => [b.log_date, b.weight_kg]), [['2026-11-01', 91.7], ['2026-11-02', 90]]);
});

test('workouts become exercise sessions with their real times', () => {
  let data = D.emptyData(content);
  const s = D.startWorkout(data, { date: '2026-11-02', sessionKey: 'upper', label: 'Upper' });
  data = D.addSet(s.data, s.workoutId, { exerciseId: 1, reps: 10, weightKg: 40 });
  data = D.editWorkout(data, s.workoutId, { started_at: at('2026-11-02', 7) });
  data = D.finishWorkout(data, s.workoutId, { now: at('2026-11-02', 8) });
  data = D.logSession(data, { date: '2026-11-03', type: 'padel', label: 'Padel', durationMin: 90, now: at('2026-11-03', 20) });
  const [gym, padel] = healthWorkouts(data);
  assert.deepEqual([gym.start, gym.end, gym.kind, gym.title, gym.notes], [at('2026-11-02', 7), at('2026-11-02', 8), 'strength', 'Gym: Upper', '1 set']);
  // A logged session has no start time: it starts at the session time and lasts its 90 minutes.
  assert.equal(padel.kind, 'other');
  assert.equal(padel.start, at('2026-11-03', 7));
  assert.equal(padel.end - padel.start, 90 * 60000);
});

test('an imported workout with only a date and a duration starts at the session time', () => {
  const data = { ...D.emptyData(content), workouts: [{ id: 7, log_date: '2026-10-01', workout_type: 'gym', notes: 'Pull', duration_min: 50, sets: [{ id: 1 }], checklist_items: [], started_at: null, finished_at: null }] };
  const [w] = healthWorkouts(data, '07:00');
  assert.equal(w.start, at('2026-10-01', 7));
  assert.equal(w.end - w.start, 50 * 60000);
});

test('Health Connect gets the session type and name, never typed notes (SEC-15)', () => {
  assert.equal(healthTitle({ workout_type: 'gym', notes: 'Upper A' }), 'Gym: Upper A');
  assert.equal(healthTitle({ workout_type: 'padel', notes: 'Padel · lost 6-2, knee hurt' }), 'Padel');
  assert.equal(healthTitle({ workout_type: 'cardio', notes: 'Zone 2 · felt dizzy' }), 'Cardio: Zone 2');
  assert.equal(healthTitle({ workout_type: 'gym', notes: null }), 'Gym');
  assert.equal(healthTitle({ workout_type: 'pilates', notes: '' }), 'Workout');
  assert.equal(healthTitle({ workout_type: 'yoga', notes: 'Yoga flow: Open hips' }), 'Yoga: Yoga flow: Open hips');
  assert.equal(healthTitle({ workout_type: 'gym', notes: 'x'.repeat(100) }).length, 'Gym: '.length + 40);
  let data = D.emptyData(content);
  data = D.logSession(data, { date: '2026-11-03', type: 'recovery', label: 'Mobility', notes: 'sore back', durationMin: 20, now: at('2026-11-03', 20) });
  const [w] = healthWorkouts(data);
  assert.equal(w.title, 'Recovery: Mobility');
  assert.ok(!JSON.stringify(w).includes('sore back'));
});

test('deleting a workout keeps ids rising and queues its Health Connect record (DA-5)', () => {
  let data = D.emptyData(content);
  data = { ...data, settings: { ...data.settings, health: { enabled: true } } };
  const a = D.startWorkout(data, { date: '2026-11-02', sessionKey: 'upper', label: 'Upper' });
  const b = D.startWorkout(a.data, { date: '2026-11-03', sessionKey: 'lower', label: 'Lower' });
  assert.deepEqual([a.workoutId, b.workoutId], [1, 2]);
  data = D.deleteWorkout(b.data, 2);
  assert.deepEqual(pendingHealthDeletes(data), [2]);
  assert.equal(data.settings.ids.workout, 2);
  const c = D.startWorkout(data, { date: '2026-11-04', sessionKey: 'upper', label: 'Upper' });
  assert.equal(c.workoutId, 3, 'the deleted id is not used again');
  assert.equal(D.logSession(data, { date: '2026-11-04', type: 'padel', label: 'Padel' }).workouts.at(-1).id, 3);
  assert.equal(D.deleteWorkout(data, 99), data, 'an unknown id changes nothing');
  assert.deepEqual(pendingHealthDeletes(clearHealthDeletes(data, [2])), []);
  assert.equal(clearHealthDeletes(D.emptyData(content), [2]).settings.health, undefined);
  // Health Connect off, or an imported workout: nothing to remove there.
  const off = D.startWorkout(D.emptyData(content), { date: '2026-11-02', sessionKey: 'upper', label: 'Upper' });
  assert.deepEqual(pendingHealthDeletes(D.deleteWorkout(off.data, 1)), []);
  assert.equal(D.deleteWorkout(off.data, 1).settings.ids.workout, 1);
  assert.deepEqual(pendingHealthDeletes({ settings: { health: { deleted_workouts: [1, 'x', -2, 2.5] } } }), [1]);
});

test('a logged session with no start never overlaps another that day (3 Dec 2026)', () => {
  const W = (id, extra) => ({ id, log_date: '2026-12-02', workout_type: 'gym', sets: [], checklist_items: [], started_at: null, finished_at: null, duration_min: 30, ...extra });
  const am = Date.parse('2026-12-02T07:00:00');
  const out = healthWorkouts({ workouts: [W(1, { started_at: am, finished_at: am + 3600000, sets: [{}] }), W(2, { workout_type: 'cardio' }), W(3, { workout_type: 'cardio' })] }, '07:00', '20:00');
  const hm = (ms) => new Date(ms).toTimeString().slice(0, 5);
  assert.deepEqual(out.map((w) => hm(w.start)), ['07:00', '20:00', '20:30']);
  for (let i = 0; i < out.length; i += 1) for (let j = i + 1; j < out.length; j += 1) assert.ok(out[i].end <= out[j].start || out[j].end <= out[i].start);
  // Alone on its day it still goes at the session time.
  assert.equal(hm(healthWorkouts({ workouts: [W(4, { workout_type: 'cardio' })] }, '07:00', '20:00')[0].start), '07:00');
});

test('a session moved off the session time gets a higher version, so a resync replaces it', () => {
  const am = Date.parse('2026-12-02T07:00:00');
  const W = (id, extra) => ({ id, log_date: '2026-12-02', workout_type: 'cardio', sets: [], checklist_items: [], started_at: null, finished_at: 5000, duration_min: 30, ...extra });
  const [, moved] = healthWorkouts({ workouts: [W(1, { workout_type: 'gym', started_at: am, finished_at: am + 3600000 }), W(2)] }, '07:00', '20:00');
  assert.equal(moved.version, 5001 + 2 * RECORD_GEN);
  assert.equal(healthWorkouts({ workouts: [W(3)] }, '07:00', '20:00')[0].version, 5000 + 2 * RECORD_GEN);
});

test('each data set keys its Health Connect records, so a fresh start never overwrites old ones (AND-3)', () => {
  // A copy that already shared workouts keeps the old ids.
  assert.equal(recordKeyFor({ enabled: true, workouts_since: 0 }, () => 'new'), '');
  assert.equal(recordKeyFor({ enabled: false, workouts_since: 5 }, () => 'new'), '');
  // A new or wiped copy gets its own key; a set key is kept.
  assert.equal(recordKeyFor({}, () => 'abc123'), 'abc123');
  assert.equal(recordKeyFor({ record_key: 'k9', enabled: true }, () => 'new'), 'k9');
  assert.equal(recordKeyFor({ record_key: 'BAD KEY!' }, () => 'new'), 'new');
  assert.match(recordKeyFor({}), /^[a-z0-9]{12}$/);
  assert.notEqual(recordKeyFor({}), recordKeyFor({}));
  const keyed = { settings: { health: { record_key: 'k9' } } };
  assert.equal(healthRecordId(keyed, 3), 'fitness-os-workout-k9-3');
  assert.equal(healthRecordId({ settings: { health: { record_key: '' } } }, 3), 'fitness-os-workout-3');
  assert.equal(healthRecordId({}, 3), 'fitness-os-workout-3');
  const w = { id: 3, log_date: '2026-11-02', workout_type: 'gym', notes: 'Upper', sets: [{ id: 1 }], checklist_items: [], started_at: null, finished_at: 5000 };
  assert.equal(healthWorkouts({ ...keyed, workouts: [w] })[0].key, 'fitness-os-workout-k9-3');
});

test('records written before the current generation are replaced by a higher version (AND-04)', () => {
  assert.ok(RECORD_GEN >= 2);
});

test('T-35: a Health Connect correction updates its own day, never one changed in the app', () => {
  let data = D.emptyData(content);
  data = mergeWeighIns(data, [{ time: at('2026-11-01', 7), kg: 91 }, { time: at('2026-11-02', 7), kg: 90 }]).data;
  data = D.logBody(data, { log_date: '2026-11-02', weight_kg: 89.5 }); // fixed by hand in the app
  data = D.logBody(data, { log_date: '2026-11-03', weight_kg: 89 }); // typed in the app
  const r = mergeWeighIns(data, [{ time: at('2026-11-01', 7), kg: 90.4 }, { time: at('2026-11-02', 7), kg: 88 }, { time: at('2026-11-03', 7), kg: 70 }]);
  assert.equal(r.added, 0);
  assert.equal(r.updated, 1);
  assert.deepEqual(r.data.body_logs.map((b) => [b.log_date, b.weight_kg]), [['2026-11-01', 90.4], ['2026-11-02', 89.5], ['2026-11-03', 89]]);
  // The same reading again changes nothing.
  assert.equal(mergeWeighIns(r.data, [{ time: at('2026-11-01', 7), kg: 90.4 }]).updated, 0);
});
