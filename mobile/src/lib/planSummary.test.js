// The plan-ready list (Arise review, Dec 2026).
import assert from 'node:assert/strict';
import test from 'node:test';

import { emptyData, waterFromWeight, waterGoal } from './data.js';
import { planSummary, restText } from './planSummary.js';
import { QUESTIONS } from './safety.js';
import { finishSetup } from './setup.js';
import { content } from './testContent.js';

const TODAY = '2026-12-07';
const ALL_NO = Object.fromEntries(QUESTIONS.map((q) => [q.key, false]));
const run = (a) => {
  const after = finishSetup(emptyData(content), content, a, TODAY);
  return { after, sum: planSummary(after, content, a, TODAY) };
};
const SMALL = { gender: 'female', birth_year: 1996, height_cm: 163, weight_kg: 60, goal: 'lose', goal_kg: 55, where: 'home', days: 2, experience: 'new', job: 'desk', screening: ALL_NO };
const BIG = { gender: 'male', birth_year: 1990, height_cm: 185, weight_kg: 110, goal: 'gain', where: 'gym', days: 4, experience: 'some', job: 'manual', screening: ALL_NO };

test('water from weight: 35 ml a kg, stepped and clamped, extras only on yes', () => {
  assert.equal(waterFromWeight(80), 2750); // 2800 -> nearest 250
  assert.equal(waterFromWeight(60), 2000); // 2100 -> 2000
  assert.equal(waterFromWeight(null), null);
  assert.equal(waterFromWeight(0), null);
  assert.equal(waterFromWeight(20), 1000);
  assert.equal(waterFromWeight(250), 6000);
  assert.equal(waterFromWeight(60, { pregnant: true }), 2500); // 2400
  assert.equal(waterFromWeight(60, { breastfeeding: true }), 2750); // 2800
  assert.equal(waterFromWeight(60, {}), 2000);
});

test('finishSetup saves the water goal only when a weight is given', () => {
  assert.equal(run(SMALL).after.settings.water_goal_ml, 2000);
  assert.equal(waterGoal(run(BIG).after), 3750); // 3850 -> 3750
  const none = run({ ...SMALL, weight_kg: null, goal_kg: null });
  assert.equal(none.after.settings.water_goal_ml, undefined);
  assert.equal(none.sum.waterMl, null);
  assert.equal(waterGoal(none.after), 3000);
});

test('two different people get different numbers', () => {
  const s = run(SMALL).sum;
  const b = run(BIG).sum;
  for (const k of ['kcal', 'protein', 'waterMl']) assert.notEqual(s[k], b[k], k);
  assert.ok(b.kcal > s.kcal);
  assert.equal(s.waterMl, 2000);
  assert.equal(b.waterMl, 3750);
  assert.ok(s.carbs > 0 && s.fat > 0);
  // Home is a 3-day plan whatever was chosen; the gym pick follows the days.
  assert.equal(s.perWeek, 3);
  assert.equal(s.chosenDays, 2);
  assert.equal(b.perWeek, 4);
  // A lose goal with a goal weight has a date; gain has no goal weight.
  assert.equal(s.goal.kg, 55);
  assert.match(s.goal.date, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(b.goal, null);
});

test('kcal and macros are null when the check is skipped or kcal is hidden', () => {
  const skipped = run({ ...SMALL, screening: null }).sum;
  assert.equal(skipped.kcal, null);
  assert.equal(skipped.protein, null);
  assert.equal(skipped.carbs, null);
  // An eating-disorder "yes" hides kcal and weight: no kcal, water or goal.
  const eating = run({ ...SMALL, screening: { ...ALL_NO, eating: true } });
  assert.equal(eating.sum.kcal, null);
  assert.equal(eating.sum.goal, null);
  assert.equal(eating.sum.waterMl, null);
  assert.equal(eating.after.settings.water_goal_ml, undefined);
  // The person's own hide_kcal switch.
  const after = { ...run(SMALL).after };
  const hidden = planSummary({ ...after, safety: { ...after.safety, hide_kcal: true } }, content, SMALL, TODAY);
  assert.equal(hidden.kcal, null);
  assert.equal(hidden.fat, null);
});

test('no body answers: no kcal, the plan rows still come', () => {
  const s = run({ where: 'gym', days: 3, experience: 'new', screening: ALL_NO }).sum;
  assert.equal(s.kcal, null);
  assert.equal(s.waterMl, null);
  assert.equal(s.goal, null);
  assert.equal(s.perWeek, 3);
  assert.ok(s.sessionMin[0] > 0);
});

test('rest is the routine\'s own: main lift and the median of the others', () => {
  const gym = run({ ...BIG, days: 3, experience: 'new' }).sum; // starter-3
  assert.equal(gym.restMain, 120);
  assert.ok(gym.restOther > 0 && gym.restOther <= gym.restMain);
  const home = run(SMALL).sum; // home-3: 45 s everywhere
  assert.equal(home.restMain, 45);
  const t = (k, v) => `${k}:${v.n}`;
  assert.equal(restText(45, t), 'story.plan.sec:45');
  assert.equal(restText(75, t), 'story.plan.sec:75');
  assert.equal(restText(120, t), 'story.plan.min:2');
  assert.equal(restText(150, t), 'story.plan.min:2.5');
  assert.equal(restText(null, t), null);
});

test('beginner gym plan lands near 45 min, a range across the week', () => {
  const [lo, hi] = run({ ...BIG, days: 3, experience: 'new' }).sum.sessionMin;
  assert.ok(lo >= 35 && lo <= 50, String(lo));
  assert.ok(hi >= lo && hi <= 65, String(hi));
});

test('every field is null-safe on skipped answers', () => {
  const s = run({}).sum;
  assert.equal(s.kcal, null);
  assert.equal(s.waterMl, null);
  assert.equal(s.goal, null);
  assert.equal(s.chosenDays, null);
  assert.ok(s.perWeek > 0);
  const empty = planSummary(null, content, {}, TODAY);
  assert.ok(Object.values(empty).every((v) => v === null));
});

test('under 18: no goal line even with a goal weight', () => {
  const s = run({ ...SMALL, birth_year: 2010 }).sum;
  assert.equal(s.goal, null);
});
