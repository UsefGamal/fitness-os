import { test } from 'node:test';
import assert from 'node:assert/strict';

import content from '../content.json' with { type: 'json' };
import { targetFor } from './muscles.js';
import { followSteps } from './followAlong.js';
import { dayMuscles, itemLine, warmupFor } from './warmupDrills.js';

const T = content.training;
const targetOf = (n) => targetFor(n, T);
const tempo = T.routines.find((r) => /slow tempo/.test(r.name));
const dayOf = (routine, key) => routine.program.find((d) => d.key === key);
const ppl = T.routines.find((r) => r.program.some((d) => d.key === 'pull') && !/slow tempo/.test(r.name));

test('dayMuscles ranks main muscles by sets and drops helpers that are main', () => {
  const m = dayMuscles([{ name: 'Leg Extension', sets: 2 }, { name: 'Leg Press', sets: 4 }], targetOf);
  assert.deepEqual(m.main, ['quadriceps', 'glutes']);
  assert.ok(!m.helpers.includes('quadriceps'));
  assert.ok(m.helpers.includes('hamstrings'));
  assert.deepEqual(dayMuscles([{ name: 'No such move', sets: 3 }], targetOf), { main: [], helpers: [] });
});

test('itemLine writes the plan line the Python export writes', () => {
  assert.equal(itemLine({ name: 'SA Pullover', sets: 2, reps: '10-12', warm_up_pct: '20-50' }), 'SA Pullover 2x10-12 at 20-50%');
  assert.equal(itemLine({ name: 'Wall Slide', sets: 1, reps: '10' }), 'Wall Slide 1x10');
});

test('an unchanged plan day keeps its opener and every one of its own items', () => {
  for (const day of tempo.program) {
    const w = warmupFor(day, T);
    assert.equal(w.lines[0], day.pre_cardio, day.key);
    assert.deepEqual(w.items, day.warmup_items.map(itemLine), day.key);
    // Drills come before the plan's items, which sit closest to the first lift.
    assert.deepEqual(w.lines, [day.pre_cardio, ...w.drills, ...w.items], day.key);
  }
});

test('a swap that brings a new muscle brings its drill', () => {
  const push = dayOf(ppl, 'push');
  const before = warmupFor(push, T);
  assert.ok(!before.drills.some((l) => l.startsWith('Bodyweight Squat')));
  const swapped = { ...push, exercises: [{ name: 'Leg Press', sets: 4 }, ...push.exercises.slice(1)] };
  const after = warmupFor(swapped, T);
  assert.ok(after.drills.some((l) => l.startsWith('Bodyweight Squat')), after.drills.join(' / '));
});

test('a generic leg item leaves a day that trains no legs', () => {
  const pull = dayOf(ppl, 'pull');
  const w = warmupFor(pull, T);
  assert.ok(pull.warmup_items.some((i) => i.name === 'Glute Bridge'));
  assert.ok(!w.items.some((l) => l.startsWith('Glute Bridge')), w.items.join(' / '));
  assert.ok(w.drills.some((l) => l.startsWith('Reach and Pull-down')), w.drills.join(' / '));
});

test('a joint-prep item stays on a day that trains the same body part', () => {
  const push = dayOf(tempo, 'push');
  assert.ok(warmupFor(push, T).items.some((l) => l.startsWith('Rotator Cuff')));
});

test('an own workout with no warm-up gets the opener and drills for its muscles', () => {
  const own = { key: 'mine', pre_cardio: '', warmup_items: [], exercises: [{ name: 'Bench Press', sets: 3 }, { name: 'Leg Press', sets: 3 }] };
  const w = warmupFor(own, T);
  assert.equal(w.lines[0], T.warmup.opener);
  assert.ok(w.drills.length >= 2 && w.drills.length <= T.warmup.max, w.drills.join(' / '));
  assert.ok(w.drills.some((l) => l.startsWith('Wall Push-up')));
  assert.ok(w.drills.some((l) => l.startsWith('Bodyweight Squat')));
});

test('no drill twice, and none that repeats a plan item by name', () => {
  const home = T.routines.flatMap((r) => r.program).find((d) => d.warmup_items?.some((i) => /arm circles/i.test(i.name)));
  const w = warmupFor({ ...home, exercises: [{ name: 'Overhead Press', sets: 3 }] }, T);
  const names = w.lines.map((l) => l.toLowerCase().replace(/[^a-z]/g, '').slice(0, 10));
  assert.equal(new Set(names).size, names.length, w.lines.join(' / '));
});

test('a day with no exercises is only its own items', () => {
  const w = warmupFor({ pre_cardio: '5 min walk', warmup_items: [], exercises: [] }, T);
  assert.deepEqual(w.lines, ['5 min walk']);
  assert.deepEqual(warmupFor(null, T).drills, []);
});

test('every drill line plays on the follow-along timer', () => {
  const lines = T.warmup.drills.map((r) => `${r.name}, ${r.amount}`);
  const steps = followSteps(lines);
  for (const s of steps) assert.ok(s.seconds > 0 && s.name && !/\d/.test(s.name), s.label);
});

test('a lower day drops the push-up item; the drills stay short', () => {
  const ul = T.routines.find((r) => r.program.some((d) => d.key === 'lower_a'));
  const w = warmupFor(dayOf(ul, 'lower_a'), T);
  assert.ok(!w.items.some((l) => l.startsWith('Push-up')), w.items.join(' / '));
  assert.ok(w.drills.length + w.items.length <= T.warmup.max);
  const leg = warmupFor(dayOf(tempo, 'leg'), T);
  assert.equal(leg.drills.length <= 1, true, leg.drills.join(' / '));
});

test('a blocked drill or item is left out (safety limits)', () => {
  const legs = dayOf(ppl, 'legs');
  const noSquat = (n) => !/squat|lunge/i.test(n);
  const w = warmupFor(legs, T, { allow: noSquat });
  assert.ok(w.lines.every((l) => noSquat(l)), w.lines.join(' / '));
  assert.ok(w.drills.length >= 1);
});

test('an item that repeats the opener is left out', () => {
  const day = { pre_cardio: '5 min brisk walk or jog in place', warmup_items: [{ name: 'Jog in place', sets: 1, reps: '1 min' }], exercises: [{ name: 'Push-up', sets: 3 }] };
  assert.ok(!warmupFor(day, T).items.length);
});
