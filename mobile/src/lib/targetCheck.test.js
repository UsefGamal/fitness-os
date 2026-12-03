import { test } from 'node:test';
import assert from 'node:assert/strict';

import { addDays } from './dates.js';
import { adjustTotal, clearAdjustments, undoAdjustment, extrasPerDay, keepTarget, lowerTarget, mealsShare, raiseTarget, stepFor, targetCheckDue, trendFlat, weeklyLoss } from './targetCheck.js';

const SLOTS = ['breakfast', 'lunch', 'dinner'];
const TODAY = '2027-01-31';
const days = (n, fn) => Array.from({ length: n }, (_, i) => fn(addDays(TODAY, -i), i));
const flatLogs = (kg = 85) => days(28, (d) => ({ log_date: d, weight_kg: kg })).reverse();
const allMeals = () => days(21, (d) => SLOTS.map((s) => ({ log_date: d, meal_slot: s, completed: true }))).flat();
const base = (extra = {}) => ({
  profile: { date_of_birth: '1990-01-01' },
  safety: { gates: {} },
  diet: {},
  settings: {},
  goals: [{ id: 'g1', set_on: '2026-11-01', direction: 'lose', ended_on: null }],
  body_logs: flatLogs(),
  meal_logs: allMeals(),
  ...extra,
});
const targets = { source: 'profile', mode: 'lose', kcal: 2000, tdee: 2900 };
const due = (d, t = targets) => targetCheckDue(d, { targets: t, slots: SLOTS, minKcal: 1500, today: TODAY });

test('three flat weeks with the meals ticked: offer 150 kcal less', () => {
  assert.deepEqual(due(base()), { dir: 'down', step: 150 });
  assert.equal(stepFor(2400), 100);
  assert.deepEqual(due(base(), { ...targets, tdee: 2300 }), { dir: 'down', step: 100 });
});

test('a trend still moving, too few weigh-ins or too few meals: no offer', () => {
  const falling = days(28, (d, i) => ({ log_date: d, weight_kg: 85 + i * 0.1 })).reverse();
  assert.equal(trendFlat(falling, TODAY), false);
  assert.equal(due(base({ body_logs: falling })), null);
  assert.equal(due(base({ body_logs: flatLogs().slice(-5) })), null);
  const half = allMeals().filter((_, i) => i % 2);
  assert.ok(mealsShare(base({ meal_logs: half }), SLOTS, TODAY) < 0.8);
  assert.equal(due(base({ meal_logs: half })), null);
});

test('never with a limit on, calories hidden, under 18, in Ramadan, or not on a cut', () => {
  assert.equal(due(base({ safety: { gates: { no_deficit: true } } })), null);
  assert.equal(due(base({ safety: { gates: {}, hide_kcal: true } })), null);
  assert.equal(due(base({ profile: { date_of_birth: '2012-01-01' } })), null);
  assert.equal(due(base({ diet: { ramadan: { from: '2027-01-20', to: '2027-02-18' } } })), null);
  assert.equal(due(base({ goals: [{ id: 'g1', set_on: '2026-11-01', direction: 'maintain', ended_on: null }] }), { ...targets, mode: 'maintain' }), null);
  assert.equal(due(base(), { ...targets, source: 'plan' }), null);
  assert.equal(due(base(), { ...targets, kcal: 1600 }), null); // would go under the floor
});

test('at most once every three weeks: after a new goal, an adjustment or Keep as is', () => {
  assert.equal(due(base({ goals: [{ id: 'g1', set_on: '2027-01-20', direction: 'lose', ended_on: null }] })), null);
  const lowered = lowerTarget(base(), 150, '2027-01-25');
  assert.equal(adjustTotal(lowered), -150);
  assert.equal(due(lowered), null);
  assert.equal(due(keepTarget(base(), '2027-01-25')), null);
  assert.deepEqual(due(keepTarget(base(), '2027-01-10')), { dir: 'down', step: 150 });
  assert.equal(adjustTotal(lowerTarget(lowered, 100, '2027-02-20')), -250);
});

test('bad adjustment rows are ignored, and no goal means nothing to change', () => {
  const d = base({ goals: [{ id: 'g1', direction: 'lose', ended_on: null, kcal_adjust: [{ on: '2027-01-01', kcal: -100 }, { kcal: 'x' }, null] }] });
  assert.equal(adjustTotal(d), -100);
  const none = base({ goals: [] });
  assert.equal(lowerTarget(none, 150, TODAY), none);
  assert.equal(keepTarget(none, TODAY), none);
  assert.equal(due(none), null);
});

test('undo clears the adjustments', () => {
  const d = lowerTarget(base(), 150, '2027-01-25');
  assert.equal(adjustTotal(clearAdjustments(d)), 0);
  assert.equal(clearAdjustments(d).goals[0].kcal_adjust, undefined);
});

test('already at the 25% cap: no cut is offered, since it would do nothing (audit NUT-4)', () => {
  assert.deepEqual(due(base()), { dir: 'down', step: 150 });
  assert.equal(due(base(), { ...targets, reasons: ['capped'] }), null);
});

test('"Other food" is not a plan meal: it does not count toward the meals share (3 Dec 2026)', () => {
  const custom = days(21, (d) => SLOTS.map((s) => ({ log_date: d, meal_slot: s, completed: true, custom: { name: 'Pizza', kcal: 1200 } }))).flat();
  assert.equal(mealsShare({ meal_logs: custom }, SLOTS, TODAY), 0);
  assert.equal(due(base({ meal_logs: custom })), null);
});

test('no goal date: the target is at the safe pace already, so no cut is offered', () => {
  assert.equal(due(base(), { ...targets, reasons: ['no_pace'] }), null);
  assert.equal(due(base(), { ...targets, reasons: ['date_passed'] }), null);
});

// Two-way check-in (UX compare, Dec 2026).
const fastLogs = (perDay) => days(28, (d, i) => ({ log_date: d, weight_kg: 85 + i * perDay })).reverse();
const cut = { ...targets, deficit: 900, weight: 85 };

test('losing faster than 1% a week: offer to eat more, even with few meals ticked', () => {
  const logs = fastLogs(0.2); // about 1.4 kg a week at 85 kg
  assert.ok(weeklyLoss(logs, TODAY) > 0.85);
  assert.deepEqual(due(base({ body_logs: logs, meal_logs: [] }), cut), { dir: 'up', step: 150, kg: Math.round(weeklyLoss(logs, TODAY) * 10) / 10 });
  // Within 1% a week: no raise.
  assert.equal(due(base({ body_logs: fastLogs(0.08) }), cut), null);
  // Never past maintenance: the raise is what is left of the deficit.
  assert.equal(due(base({ body_logs: logs }), { ...cut, deficit: 100 }).step, 100);
  assert.equal(due(base({ body_logs: logs }), { ...cut, deficit: 20 }), null);
  // A recomp raises from 0.5% a week.
  const recomp = base({ body_logs: fastLogs(0.1), goals: [{ id: 'g1', set_on: '2026-11-01', direction: 'recomp', ended_on: null }] });
  assert.equal(due(recomp, { ...cut, mode: 'recomp' }).dir, 'up');
  // Still at most once every three weeks.
  const raised = raiseTarget(base({ body_logs: logs }), 150, '2027-01-25');
  assert.equal(adjustTotal(raised), 150);
  assert.equal(due(raised, cut), null);
});

test('no raise in a cut\'s first four weeks (water), and Undo drops only the newest change', () => {
  const logs = fastLogs(0.2);
  const fresh = base({ body_logs: logs, goals: [{ id: 'g1', set_on: '2027-01-08', direction: 'lose', ended_on: null }] });
  assert.equal(due(fresh, cut), null);
  let d = lowerTarget(lowerTarget(base(), 150, '2026-12-01'), 150, '2026-12-22');
  d = raiseTarget(d, 150, '2027-01-12');
  d = undoAdjustment(d, '2027-01-20');
  assert.equal(adjustTotal(d), -300);
  assert.equal(d.goals[0].kcal_check_kept_on, '2027-01-20');
  assert.equal(due(d, cut), null);
  d = undoAdjustment(undoAdjustment(d, TODAY), TODAY);
  assert.equal(d.goals[0].kcal_adjust, undefined);
});

test('extras on top of the plan stop a cut', () => {
  const extras = days(21, (d, i) => ({ id: i + 1, log_date: d, meal_slot: 'extra', name: 'Snack', kcal: 300, protein: 5 }));
  assert.equal(Math.round(extrasPerDay({ food_extras: extras }, TODAY)), 300);
  assert.equal(due(base({ food_extras: extras })), null);
  assert.deepEqual(due(base({ food_extras: extras.slice(0, 5) })), { dir: 'down', step: 150 });
});


// Edges found by a mutation test (3 Dec 2026).
test('target check edges: step size, the floor, three weeks between checks, the first four weeks', () => {
  assert.equal(stepFor(2500), 150);
  assert.equal(stepFor(2499), 100);
  // The floor: a cut that lands exactly on it is fine, one kcal under is not.
  assert.deepEqual(due(base(), { ...targets, kcal: 1650 }), { dir: 'down', step: 150 });
  assert.equal(due(base(), { ...targets, kcal: 1649 }), null);
  // Three weeks since the goal started: day 20 no, day 21 yes.
  const goal = (set_on) => [{ id: 'g1', set_on, direction: 'lose', ended_on: null }];
  assert.equal(due(base({ goals: goal(addDays(TODAY, -20)) })), null);
  assert.deepEqual(due(base({ goals: goal(addDays(TODAY, -21)) })), { dir: 'down', step: 150 });
  // Losing fast in the first four weeks is mostly water: no raise until day 28.
  const fast = fastLogs(0.2);
  assert.equal(due(base({ body_logs: fast, goals: goal(addDays(TODAY, -27)) }), cut), null);
  assert.equal(due(base({ body_logs: fast, goals: goal(addDays(TODAY, -28)) }), cut).dir, 'up');
  // With no weight on the targets, the last weigh-in is used.
  assert.equal(due(base({ body_logs: fast }), { ...cut, weight: undefined }).dir, 'up');
});

test('only the last three weeks count: older or unticked meals and weigh-ins are left out', () => {
  assert.equal(mealsShare(base(), SLOTS, TODAY), 1);
  const old = SLOTS.map((s) => ({ log_date: addDays(TODAY, -21), meal_slot: s, completed: true }));
  const future = SLOTS.map((s) => ({ log_date: addDays(TODAY, 1), meal_slot: s, completed: true }));
  assert.equal(mealsShare(base({ meal_logs: [...old, ...future] }), SLOTS, TODAY), 0);
  assert.equal(mealsShare(base({ meal_logs: allMeals().map((m) => ({ ...m, completed: false })) }), SLOTS, TODAY), 0);
  assert.equal(mealsShare(base(), [], TODAY), 0, 'no slots: nothing to tick');
  // Two weeks of weigh-ins give a pace; 13 days don't.
  const span = (n) => days(n, (d, i) => ({ log_date: d, weight_kg: 85 + i * 0.1 })).reverse();
  assert.equal(weeklyLoss(span(14), TODAY), null);
  assert.ok(weeklyLoss(span(15), TODAY) > 0);
  // A heavy day after today isn't counted in the trend.
  assert.equal(trendFlat([...flatLogs(), { log_date: addDays(TODAY, 1), weight_kg: 95 }], TODAY), true);
});
