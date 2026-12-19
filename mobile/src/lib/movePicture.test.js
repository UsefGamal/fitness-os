import assert from 'node:assert/strict';
import test from 'node:test';

import content from '../content.json' with { type: 'json' };
import { artPoses, MOVE_ART } from './moveArt.js';
import { drawingSrc, pictureFor } from './movePicture.js';

const T = content.training;
// A stand-in catalogue: every id the photo table names, with two photos.
// Plus the catalogue entries some lines find by their own name.
const BY_NAME = ['Quad_Stretch', 'Hamstring_Stretch', 'Elbow_Circles', 'Wrist_Circles', 'Box_Squat'];
const byId = new Map([...Object.values(T.exercise_photos), ...BY_NAME].map((id) => [id, { id, name: id.replace(/_/g, ' '), photos: [`img/${id}/0.webp`, `img/${id}/1.webp`], thumb: `img/${id}/thumb.webp` }]));

test('a photo comes first, with its start and end pose', () => {
  const p = pictureFor('Cat-Cow 8 reps', T, byId);
  assert.equal(p.kind, 'photo');
  assert.deepEqual(p.srcs, ['exercise-db/img/Cat_Stretch/0.webp', 'exercise-db/img/Cat_Stretch/1.webp']);
  assert.equal(p.thumb, 'exercise-db/img/Cat_Stretch/thumb.webp');
});

test('line spellings find the same photo', () => {
  assert.equal(pictureFor('Glute bridges x15', T, byId).entry.id, 'Butt_Lift_Bridge');
  assert.equal(pictureFor('Arm circles x10 each direction', T, byId).entry.id, 'Arm_Circles');
  assert.equal(pictureFor('Decline Push-up (harder)', T, byId).entry.id, 'Decline_Push-Up');
});

test('a RepDB drawing fills in where no photo fits', () => {
  const p = pictureFor('Front Leg Swing', T, byId);
  assert.equal(p.kind, 'drawing');
  assert.deepEqual(p.srcs, [drawingSrc('leg-swing-front-to-back-start'), drawingSrc('leg-swing-front-to-back-peak')]);
  assert.deepEqual(pictureFor('Wall Sit', T, byId).srcs, ['exercise-art/wall-sit-main.webp']);
});

test('drawings still show before the catalogue loads', () => {
  assert.equal(pictureFor('Leg swings x10/leg', T, null).kind, 'drawing');
  assert.equal(pictureFor('Cat-Cow', T, null), null);
});

test('our own drawings cover the rest', () => {
  assert.deepEqual(pictureFor('Wall Slide 1x10-12', T, byId), { kind: 'art', art: 'wall-slide' });
  assert.deepEqual(pictureFor('Tibia Wall', T, byId), { kind: 'art', art: 'tibia-wall' });
});

test('timed lines get a picture of the activity', () => {
  assert.equal(pictureFor('5 min easy walk or bike', T, byId).srcs[0], drawingSrc('walking-main'));
  assert.equal(pictureFor('15 min cycling. Brisk walk or easy bike after the workout.', T, byId).srcs[0], drawingSrc('stationary-bike-main'));
  assert.deepEqual(pictureFor('Slow breathing, 4 min', T, byId), { kind: 'art', art: 'breathe' });
  assert.deepEqual(pictureFor('Foam roll quads and calves (optional), 5 min', T, byId), { kind: 'art', art: 'roll' });
  assert.deepEqual(pictureFor('3 min jog in place', T, byId), { kind: 'art', art: 'jog' });
});

test('nothing for an empty line or an unknown move', () => {
  assert.equal(pictureFor('', T, byId), null);
  assert.equal(pictureFor('Juggling', T, byId), null);
});

test('every drawing key the content names has a start and an end pose', () => {
  for (const key of new Set(Object.values(T.exercise_drawings.art))) {
    const poses = artPoses(key);
    assert.ok(poses && poses.length === 2, key);
    for (const p of poses) assert.ok(p.ink?.length && p.head, key);
  }
  for (const [, pic] of T.exercise_drawings.timed) if (pic.startsWith('art:')) assert.ok(MOVE_ART[pic.slice(4)], pic);
});

// Every line Follow along can play, from every plan, routine and session.
function allLines() {
  const lines = new Set();
  const add = (xs) => (xs || []).forEach((x) => typeof x === 'string' && lines.add(x));
  const days = [...T.program, ...T.routines.flatMap((r) => r.program || []), ...T.home_program];
  for (const d of days) { add(d.warmup); add(d.cooldown); (d.warmup_items || []).forEach((w) => lines.add(w.name)); }
  for (const d of T.home_program) d.exercises.forEach((e) => lines.add(e.name));
  add(T.cardio_session.warmup); add(T.cardio_session.cooldown);
  T.warmup.drills.forEach((d) => lines.add(d.name));
  T.cooldown.stretches.forEach((s) => lines.add(s.name));
  T.progressions.forEach((p) => p.steps.forEach((s) => lines.add(s.name)));
  Object.entries(T.home_alternates).forEach(([k, v]) => { lines.add(k); add(v); });
  Object.values(T.recovery.lines).forEach((l) => lines.add(l.replace('{n}', '5')));
  return [...lines];
}

test('every Follow along line, home move and ladder step has a picture', () => {
  const missing = allLines().filter((l) => !pictureFor(l, T, byId));
  assert.deepEqual(missing, []);
});
