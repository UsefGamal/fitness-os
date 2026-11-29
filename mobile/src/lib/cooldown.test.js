// Stretch cool-down after a session (cooldown.js).
import assert from 'node:assert/strict';
import test from 'node:test';

import { emptyData, logSession } from './data.js';
import { cooldownLines, cooldownMinutes, workedMuscles } from './cooldown.js';
import { content } from './testContent.js';

const T = content.training;
const C = T.cooldown;
const one = (fields) => logSession(emptyData(content), { date: '2026-11-18', ...fields }).workouts[0];
const names = (lines) => lines.map((l) => l.split(',')[0]);

test('a leg day stretches legs, standing first, then the floor', () => {
  const lines = cooldownLines({ main: ['quadriceps', 'glutes', 'hamstrings'], helpers: ['calves'] }, C);
  assert.deepEqual(names(lines), ['Wall Calf Stretch', 'Side-lying Quad Stretch', 'Seated Hamstring Stretch', 'Figure-four Glute Stretch']);
  assert.ok(lines.every((l) => /, \d+s/.test(l)));
});

test('one stretch covers several muscles once, and the list stops at the max', () => {
  const quads = cooldownLines({ main: ['hip flexors', 'quadriceps'], helpers: [] }, C);
  assert.deepEqual(names(quads), ['Kneeling Hip Flexor Stretch']);
  const back = cooldownLines({ main: ['lower back'], helpers: [] }, C);
  assert.deepEqual(names(back), ["Child's Pose"]);
  const all = cooldownLines({ main: C.stretches.flatMap((s) => s.muscles), helpers: [] }, C);
  assert.equal(all.length, C.max);
});

test('nothing to stretch gives no lines', () => {
  assert.deepEqual(cooldownLines({ main: [], helpers: [] }, C), []);
  assert.deepEqual(cooldownLines({ main: ['shins'], helpers: [] }, C), []);
});

test('gym sets pick muscles by exercise, most worked first', () => {
  const name = Object.keys(T.exercise_targets).find((n) => T.exercise_targets[n].main.includes('chest'));
  const exercises = [{ id: 1, name }];
  const w = { workout_type: 'gym', sets: [{ exercise_id: 1 }, { exercise_id: 1 }] };
  const m = workedMuscles(w, exercises, T);
  assert.ok(m.main.includes('chest'));
  assert.ok(m.helpers.every((h) => !m.main.includes(h)));
});

test('padel and cardio use their session muscles; recovery has none', () => {
  const padel = workedMuscles(one({ type: 'padel', durationMin: 90 }), [], T);
  assert.deepEqual(padel.main.slice().sort(), ['calves', 'glutes', 'quadriceps']);
  assert.ok(names(cooldownLines(padel, C)).includes('Seated Hamstring Stretch'));
  assert.deepEqual(workedMuscles(one({ type: 'recovery' }), [], T), { main: [], helpers: [] });
  assert.deepEqual(workedMuscles(null, [], T), { main: [], helpers: [] });
});

test('a note rides after the hold and the timer still reads the hold', () => {
  const [line] = cooldownLines({ main: ['forearms'], helpers: [] }, C);
  assert.equal(line, 'Kneeling Forearm Stretch, 30s, lean back only a little');
  assert.equal(cooldownMinutes([line]), 1);
});

test('minutes count both sides', () => {
  assert.equal(cooldownMinutes(['Wall Calf Stretch, 30s/side']), 1);
  assert.equal(cooldownMinutes(['A, 30s/side', 'B, 30s/side', 'C, 30s/side']), 3);
});
