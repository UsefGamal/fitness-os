import assert from 'node:assert/strict';
import { test } from 'node:test';

import { allowedFor, blockedBy, safetyRules } from './exerciseSafety.js';
import { content } from './testContent.js';

const SS = content.training.safety_swaps;
const today = '2026-12-08';
const person = ({ areas = [], low = false, pregnant = false, beginnerOnly = false } = {}) => ({
  safety: { screen_version: 1, gates: { ...(pregnant ? { pregnancy_safe: true } : {}), ...(beginnerOnly ? { beginner_only: true } : {}) }, ...(areas.length ? { injury_areas: areas } : {}), ...(low ? { low_impact: true } : {}) },
  profile: {},
});
const rules = (opts, level = null) => safetyRules(person(opts), today, SS, level);

// Catalogue entries as free-exercise-db has them (the audit's examples).
const cat = (name, level, equipment, category, primary, extra = {}) => ({ id: name.replace(/\W+/g, '_'), name, level, equipment, category, force: 'push', mechanic: 'compound', primary, secondary: [], ...extra });
const C = {
  jumpSquat: cat('Freehand Jump Squat', 'intermediate', 'body only', 'strength', ['quadriceps']),
  weightedJump: cat('Weighted Jump Squat', 'intermediate', 'barbell', 'strength', ['quadriceps']),
  rocket: cat('Rocket Jump', 'beginner', 'body only', 'plyometrics', ['quadriceps']),
  scissors: cat('Scissors Jump', 'beginner', 'body only', 'plyometrics', ['quadriceps']),
  hspu: cat('Handstand Push-Ups', 'expert', 'body only', 'strength', ['shoulders'], { secondary: ['triceps'] }),
  hack: cat('Hack Squat', 'beginner', 'machine', 'strength', ['quadriceps']),
  pistol: cat('Kettlebell Pistol Squat', 'expert', 'kettlebells', 'strength', ['quadriceps']),
  frontSquat: cat('Front Barbell Squat', 'expert', 'barbell', 'strength', ['quadriceps']),
  ringDips: cat('Ring Dips', 'intermediate', 'other', 'strength', ['triceps'], { secondary: ['chest', 'shoulders'] }),
  benchDip: cat('Weighted Bench Dip', 'intermediate', 'other', 'strength', ['triceps']),
  declinePush: cat('Decline Push-Up', 'beginner', null, 'strength', ['chest']),
  lyingRear: cat('Dumbbell Lying Rear Lateral Raise', 'intermediate', 'dumbbell', 'strength', ['shoulders'], { force: 'pull', mechanic: 'isolation' }),
  flatPress: cat('Close-Grip Dumbbell Press', 'beginner', 'dumbbell', 'strength', ['triceps'], { instructions: ['Lie on a flat bench holding a dumbbell in each hand.'] }),
  bentRow: cat('Bent Over Two-Dumbbell Row', 'beginner', 'dumbbell', 'strength', ['middle back'], { force: 'pull' }),
  pushups: cat('Pushups', 'beginner', 'body only', 'strength', ['chest'], { instructions: ['Lie on the floor face down and place your hands under your shoulders.'] }),
  sideRaise: cat('Side Lateral Raise', 'beginner', 'dumbbell', 'strength', ['shoulders'], { mechanic: 'isolation' }),
  legCurl: cat('Seated Leg Curl', 'beginner', 'machine', 'strength', ['hamstrings'], { force: 'pull', mechanic: 'isolation' }),
  quadStretch: cat('Quad Stretch', 'beginner', 'body only', 'stretching', ['quadriceps'], { force: 'static' }),
  clean: cat('Power Clean', 'intermediate', 'barbell', 'olympic weightlifting', ['hamstrings']),
};

test('no limits: everything is allowed, plan name or catalogue entry', () => {
  const r = rules();
  for (const e of Object.values(C)) assert.equal(blockedBy(r, e.name, e), null, e.name);
  assert.equal(allowedFor(r, 'Back Squat'), true);
});

test('no jumping: jumps by name or catalogue category are not allowed (C-F2)', () => {
  const r = rules({ low: true });
  for (const e of [C.jumpSquat, C.weightedJump, C.rocket, C.scissors, C.clean]) assert.equal(blockedBy(r, e.name, e), 'impact', e.name);
  assert.equal(blockedBy(r, 'Jump Squat'), 'impact');
  assert.equal(blockedBy(r, 'Bench Jump'), 'impact');
  // Plain squats and the plan's own low-impact swaps stay.
  assert.equal(allowedFor(r, C.hack.name, C.hack), true);
  assert.equal(allowedFor(r, 'Bodyweight Squat'), true);
  assert.equal(allowedFor(r, 'Step-up'), true);
});

test('knee: squats, lunges, pistols and jumps go; hamstring and hip work stays', () => {
  const r = rules({ areas: ['knee'] });
  for (const e of [C.hack, C.pistol, C.frontSquat, C.jumpSquat, C.rocket]) assert.equal(blockedBy(r, e.name, e), 'knee', e.name);
  assert.equal(blockedBy(r, 'Goblet Squat'), 'knee');
  assert.equal(blockedBy(r, 'Step-up'), 'knee');
  assert.equal(allowedFor(r, C.legCurl.name, C.legCurl), true);
  assert.equal(allowedFor(r, 'Romanian Deadlift'), true);
  // A stretch isn't loaded.
  assert.equal(allowedFor(r, C.quadStretch.name, C.quadStretch), true);
});

test('shoulder: dips, handstands and raises go; the reviewed swaps stay', () => {
  const r = rules({ areas: ['shoulder'] });
  for (const e of [C.ringDips, C.benchDip, C.hspu, C.sideRaise]) assert.equal(blockedBy(r, e.name, e), 'shoulder', e.name);
  assert.equal(blockedBy(r, 'Chair Dip'), 'shoulder');
  assert.equal(allowedFor(r, 'Lateral Raise in Scapula Plane'), true);
  assert.equal(allowedFor(r, 'Push-up'), true);
  assert.equal(allowedFor(r, C.pushups.name, C.pushups), true);
});

test('elbow and wrist: chin-ups, dips and curls go; hammer curls stay', () => {
  const r = rules({ areas: ['elbow_wrist'] });
  assert.equal(blockedBy(r, 'Chin-up'), 'elbow_wrist');
  assert.equal(blockedBy(r, C.ringDips.name, C.ringDips), 'elbow_wrist');
  assert.equal(blockedBy(r, 'Barbell Curl', cat('Barbell Curl', 'beginner', 'barbell', 'strength', ['biceps'])), 'elbow_wrist');
  assert.equal(allowedFor(r, 'Hammer Curl'), true);
  assert.equal(allowedFor(r, C.legCurl.name, C.legCurl), true);
});

test('lower back, hip, ankle: the audit gaps and their catalogue cousins', () => {
  const back = rules({ areas: ['lower_back'] });
  assert.equal(blockedBy(back, 'Kettlebell Swing'), 'lower_back');
  assert.equal(blockedBy(back, C.bentRow.name, C.bentRow), 'lower_back');
  assert.equal(blockedBy(back, C.frontSquat.name, C.frontSquat), 'lower_back');
  assert.equal(allowedFor(back, 'Goblet Squat'), true);
  const hip = rules({ areas: ['hip'] });
  assert.equal(blockedBy(hip, 'Romanian Deadlift'), 'hip');
  assert.equal(blockedBy(hip, 'Barbell Deadlift', cat('Barbell Deadlift', 'intermediate', 'barbell', 'strength', ['lower back'])), 'hip');
  assert.equal(allowedFor(hip, 'Leg Press'), true);
  const ankle = rules({ areas: ['ankle'] });
  assert.equal(blockedBy(ankle, 'Easy Run'), 'ankle');
  assert.equal(blockedBy(ankle, 'Trail Running/Walking', cat('Trail Running/Walking', 'beginner', null, 'cardio', ['quadriceps'])), 'ankle');
  assert.equal(allowedFor(ankle, 'Easy Bike'), true);
});

test('pregnancy: nothing lying flat, no jumps, no heavy spinal load', () => {
  const r = rules({ pregnant: true });
  for (const n of ['Hollow Hold', 'Single-leg Glute Bridge', 'Glute Bridge', 'Bench Press', 'Back Squat', 'Deadlift', 'Mountain Climbers', 'Kettlebell Swing']) assert.ok(blockedBy(r, n), n);
  for (const e of [C.declinePush, C.lyingRear, C.flatPress, C.jumpSquat, C.frontSquat, C.clean]) assert.equal(blockedBy(r, e.name, e), 'pregnancy', e.name);
  assert.equal(blockedBy(r, 'Weighted Crunches', cat('Weighted Crunches', 'beginner', 'body only', 'strength', ['abdominals'])), 'pregnancy');
  // The table's own swaps are fine, and push-ups (start face down) stay.
  for (const n of ['Incline Dumbbell Press', 'Pallof Press', 'Bear Plank', 'Side Plank', 'Bodyweight Squat', 'Romanian Deadlift', 'Side-lying Leg Raise']) assert.equal(allowedFor(r, n), true, n);
  assert.equal(allowedFor(r, C.pushups.name, C.pushups), true);
});

test('level: no expert moves for a beginner or while beginner_only is on', () => {
  assert.equal(blockedBy(rules({}, 'beginner'), C.hspu.name, C.hspu), 'level');
  assert.equal(blockedBy(rules({ beginnerOnly: true }, 'intermediate'), C.pistol.name, C.pistol), 'level');
  // Intermediate moves stay for a beginner (labelled Advanced); experts for others.
  assert.equal(allowedFor(rules({}, 'beginner'), C.jumpSquat.name, C.jumpSquat), true);
  assert.equal(allowedFor(rules({}, 'intermediate'), C.hspu.name, C.hspu), true);
  assert.equal(allowedFor(rules({}, null), C.hspu.name, C.hspu), true);
});

test('every swap the tables make is allowed for its own limit', () => {
  for (const [why, table] of Object.entries(SS.swaps)) {
    const r = { limits: [why], beginner: false, swaps: SS.swaps, fine: SS.fine };
    for (const options of Object.values(table)) for (const o of options) assert.equal(blockedBy(r, o), null, `${why}: ${o}`);
  }
});

test('nothing to judge: no rules or no name is allowed', () => {
  assert.equal(blockedBy(null, 'Back Squat'), null);
  assert.equal(blockedBy(rules({ areas: ['knee'] }), ''), null);
});
