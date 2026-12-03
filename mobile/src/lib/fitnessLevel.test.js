import assert from 'node:assert/strict';
import test from 'node:test';

import { bandFor, experienceFor, fitnessLevel, LEVELS, routineForLevel, suggestionAfterTest, TEST_KEYS, testedRoutine, testInSetup, testSteps, whoFrom } from './fitnessLevel.js';
import { emptyData } from './data.js';
import { startRoutine } from './routines.js';
import { content } from './testContent.js';

const FT = content.training.fitness_test;
const { items: ITEMS, norms: NORMS } = FT;
const man30 = { sex: 'male', age: 30 };
const woman30 = { sex: 'female', age: 30 };
const band = (key, value, move, who) => bandFor(key, { value, move }, ITEMS, NORMS, who);

test('the levels match content', () => {
  assert.deepEqual(LEVELS, FT.levels);
});

test('a result lands in its band at the edges of the table', () => {
  // Men 30-39 push-ups: Building from 12, Strong from 22.
  assert.equal(band('pushups', 11, 'Push-up', man30), 0);
  assert.equal(band('pushups', 12, 'Push-up', man30), 1);
  assert.equal(band('pushups', 21, 'Push-up', man30), 1);
  assert.equal(band('pushups', 22, 'Push-up', man30), 2);
  assert.equal(band('pushups', 0, 'Push-up', man30), 0, 'zero is Starting, not missing');
});

test('older bands are kinder; under the first band uses the first', () => {
  assert.equal(band('pushups', 13, 'Push-up', { sex: 'male', age: 55 }), 2);
  assert.equal(band('pushups', 13, 'Push-up', { sex: 'male', age: 25 }), 0);
  assert.equal(band('pushups', 17, 'Push-up', { sex: 'male', age: 16 }), 1, '16 uses the 20s row');
  assert.equal(band('plank', 25, 'Plank', { sex: 'female', age: 60 }), 1);
  assert.equal(band('plank', 25, 'Plank', { sex: 'female', age: 40 }), 0);
});

test('an easier move scores lower, a harder one higher', () => {
  // Men are measured on full push-ups: knee is one step easier.
  assert.equal(band('pushups', 25, 'Knee Push-up', man30), 1);
  assert.equal(band('pushups', 25, 'Incline Push-up', man30), 0);
  // Women are measured on knee push-ups: full is one step harder.
  assert.equal(band('pushups', 10, 'Push-up', woman30), 2);
  assert.equal(band('pushups', 10, 'Knee Push-up', woman30), 1);
  assert.equal(band('pushups', 30, 'Incline Push-up', woman30), 1, 'never above Strong before the shift');
  assert.equal(band('pushups', 1, 'Push-up', woman30), 0, 'a harder move only lifts a band that reached Building');
  assert.equal(band('pushups', 0, 'Push-up', woman30), 0);
  assert.equal(band('squats', 50, 'Box Squat', man30), 1);
  assert.equal(band('plank', 200, 'Knee Plank', man30), 1);
  assert.equal(band('squats', 50, 'Something new', man30), 2, 'an unknown move counts as the table\'s');
});

test('unknown sex takes the lower band, unknown age the 30s', () => {
  assert.equal(band('pushups', 12, 'Push-up', {}), 1, 'female full push-ups would be 2, male 1');
  assert.equal(band('pushups', 12, 'Push-up', { sex: 'other', age: null }), 1);
  assert.equal(band('pushups', 12, 'Push-up', { sex: 'male', age: NaN }), 1);
});

test('no table, no item or no number: no band', () => {
  assert.equal(bandFor('pullups', { value: 5 }, ITEMS, NORMS, man30), null);
  assert.equal(bandFor('pushups', null, ITEMS, NORMS, man30), null);
  assert.equal(bandFor('pushups', { value: 'x' }, ITEMS, NORMS, man30), null);
  assert.equal(bandFor('pushups', { value: 5 }, null, NORMS, man30), null);
  assert.equal(bandFor('pushups', { value: 5 }, ITEMS, { pushups: {} }, man30), null);
});

test('the level is the average band', () => {
  const r = (p, s, k) => ({ pushups: { value: p, move: 'Push-up' }, squats: { value: s, move: 'Bodyweight Squat' }, plank: { value: k, move: 'Plank' } });
  assert.deepEqual(fitnessLevel(r(30, 45, 100), ITEMS, NORMS, man30), { level: 'strong', bands: { pushups: 2, squats: 2, plank: 2 } });
  assert.equal(fitnessLevel(r(30, 45, 40), ITEMS, NORMS, man30).level, 'strong', '2,2,1 averages 1.67');
  assert.equal(fitnessLevel(r(30, 20, 40), ITEMS, NORMS, man30).level, 'building', '2,0,1');
  assert.equal(fitnessLevel(r(15, 20, 10), ITEMS, NORMS, man30).level, 'starting', '1,0,0 averages 0.33');
  assert.equal(fitnessLevel(r(15, 35, 10), ITEMS, NORMS, man30).level, 'building', '1,1,0 averages 0.67');
  assert.equal(fitnessLevel(r(30, 20, 10), ITEMS, NORMS, man30).level, 'building', '2,0,0: one strong move is not Starting');
  assert.equal(fitnessLevel(r(15, 35, 30), ITEMS, NORMS, man30).level, 'building', '1,1,1');
  assert.equal(fitnessLevel({ plank: { value: 95, move: 'Plank' } }, ITEMS, NORMS, man30).level, 'building', 'one move alone is never Strong');
  assert.equal(fitnessLevel(r(40, 50, 10), ITEMS, NORMS, man30).level, 'building', '2,2,0: a move at Starting keeps it under Strong');
  assert.equal(fitnessLevel({}, ITEMS, NORMS, man30), null);
  assert.equal(fitnessLevel(null, ITEMS, NORMS, man30), null);
  assert.equal(fitnessLevel({ other: { value: 3 } }, ITEMS, NORMS, man30), null);
});

test('the level moves the experience, safety keeps it new', () => {
  assert.equal(experienceFor('starting', 'some'), 'new');
  assert.equal(experienceFor('strong', 'new'), 'some');
  assert.equal(experienceFor('building', 'some'), 'some');
  assert.equal(experienceFor('building', 'new'), 'new');
  assert.equal(experienceFor('building', undefined), 'new');
  assert.equal(experienceFor('strong', 'some', { beginnerOnly: true }), 'new');
});

test('the routine for a level uses the setup pick', () => {
  assert.equal(routineForLevel({ where: 'gym', days: 3, experience: 'new' }, 'strong'), 'full-body-3');
  assert.equal(routineForLevel({ where: 'gym', days: 4, experience: 'some' }, 'starting'), 'starter-3');
  assert.equal(routineForLevel({ where: 'gym', days: 2, experience: 'some' }, 'building'), 'full-body-2');
  assert.equal(routineForLevel({ where: 'home', days: 5, experience: 'some' }, 'strong'), 'home-3');
  assert.equal(routineForLevel({ where: 'gym', days: 5, experience: 'new' }, 'strong', { beginnerOnly: true }), 'starter-3');
  assert.equal(routineForLevel(undefined, 'building'), 'starter-3');
  for (const id of ['full-body-3', 'starter-3', 'full-body-2', 'home-3', 'upper-lower-4', 'ul-ppl-5']) {
    assert.ok(content.training.routines.some((r) => r.id === id), id);
  }
});

test('setup offers the test only after a check with no doctor or pregnancy flag', () => {
  const clear = { heart: false, diabetes: false, bp_meds: false, kidney: false, eating: false, injury: false };
  assert.equal(testInSetup(clear, 'male'), true);
  assert.equal(testInSetup({ ...clear, injury: true }, 'male'), true, 'an injury: the test, with its easier note');
  assert.equal(testInSetup(null, 'male'), false, 'check skipped');
  assert.equal(testInSetup(undefined), false);
  assert.equal(testInSetup({ ...clear, heart: true }, 'male'), false);
  assert.equal(testInSetup({ ...clear, bp_meds: true }, 'male'), false);
  assert.equal(testInSetup({ ...clear, diabetes: true }, 'male'), false);
  assert.equal(testInSetup({ ...clear, pregnant: true, breastfeeding: false }, 'female'), false);
  assert.equal(testInSetup({ ...clear, pregnant: false, breastfeeding: false }, 'female'), true);
  assert.equal(testInSetup({ ...clear }, 'female'), true, 'pregnant left out: the ask-only gate stays off');
});

test('sex and age come from the profile', () => {
  assert.deepEqual(whoFrom({ profile: { gender: 'female', date_of_birth: '1990-07-01' } }, '2026-12-03'), { sex: 'female', age: 36 });
  assert.deepEqual(whoFrom({ profile: { gender: 'x' } }, '2026-12-03'), { sex: null, age: null });
  assert.deepEqual(whoFrom({}, '2026-12-03'), { sex: null, age: null });
  assert.deepEqual(whoFrom(null, '2026-12-03'), { sex: null, age: null });
});

test('after a test: the routine that fits, or none when it is running', () => {
  const today = '2026-12-03';
  const base = { ...emptyData(content), profile: { gender: 'male', date_of_birth: '1996-07-01' }, setup: { days: 3 } };
  const strong = { pushups: { value: 40, move: 'Push-up' }, squats: { value: 50, move: 'Bodyweight Squat' } };
  const onStarter = startRoutine(base, content, 'starter-3', today);
  const s = suggestionAfterTest(onStarter, content, strong, today);
  assert.equal(s.level, 'strong');
  assert.equal(s.routine, 'full-body-3');
  const onFull = startRoutine(base, content, 'full-body-3', today);
  assert.equal(suggestionAfterTest(onFull, content, strong, today).routine, null, 'already on it');
  const weak = { pushups: { value: 2, move: 'Push-up' } };
  assert.equal(suggestionAfterTest(onFull, content, weak, today).routine, 'starter-3');
  const home = startRoutine(base, content, 'home-3', today);
  assert.equal(suggestionAfterTest(home, content, strong, today).routine, null, 'home stays home');
  for (const gate of ['beginner_only', 'needs_clearance', 'pregnancy_safe']) {
    const gated = { ...onStarter, safety: { gates: { [gate]: true } } };
    assert.equal(suggestionAfterTest(gated, content, strong, today).routine, null, `${gate} keeps the starter plan`);
  }
  assert.equal(suggestionAfterTest({ ...base, program: { blocks: [] } }, content, strong, today).routine, null, 'nothing running');
  assert.equal(suggestionAfterTest(onStarter, content, {}, today), null);
});

test('setup test screens: none, the offer, then every move and the result', () => {
  const clear = { heart: false, diabetes: false, bp_meds: false, kidney: false, eating: false, injury: false };
  assert.deepEqual(TEST_KEYS, ITEMS.map((i) => i.key), 'same order as content');
  assert.deepEqual(testSteps({ screening: null }), []);
  assert.deepEqual(testSteps(), []);
  assert.deepEqual(testSteps({ screening: { ...clear, heart: true }, gender: 'male' }), []);
  assert.deepEqual(testSteps({ screening: clear, gender: 'male' }), ['ftest']);
  assert.deepEqual(testSteps({ screening: clear, gender: 'male', ftest: null }), ['ftest']);
  assert.deepEqual(testSteps({ screening: clear, gender: 'male', ftest: { taking: true } }), ['ftest', 'ftest_pushups', 'ftest_squats', 'ftest_plank', 'ftest_result']);
});

test('"Use this plan" is worked out again from the answers as they are at the end', () => {
  const clear = { heart: false, diabetes: false, bp_meds: false, kidney: false, eating: false, injury: false };
  const results = { pushups: { value: 30, move: 'Push-up' }, squats: { value: 45, move: 'Bodyweight Squat' } };
  const a = { gender: 'male', birth_year: 1996, where: 'gym', days: 3, experience: 'new', screening: clear, ftest: { taking: true, results, use: true, routine: 'ul-ppl-5' } };
  const today = '2026-12-03';
  assert.equal(testedRoutine(a, ITEMS, NORMS, today), 'full-body-3', 'the saved id is not trusted');
  assert.equal(testedRoutine({ ...a, days: 4 }, ITEMS, NORMS, today), 'upper-lower-4', 'days changed after');
  assert.equal(testedRoutine({ ...a, where: 'home' }, ITEMS, NORMS, today), 'home-3');
  assert.equal(testedRoutine({ ...a, screening: { ...clear, injury: true } }, ITEMS, NORMS, today), 'starter-3', 'an injury answered later keeps beginner plans');
  assert.equal(testedRoutine({ ...a, birth_year: 2010 }, ITEMS, NORMS, today), 'starter-3', 'under 18');
  assert.equal(testedRoutine({ ...a, screening: { ...clear, heart: true } }, ITEMS, NORMS, today), null, 'test no longer offered');
  assert.equal(testedRoutine({ ...a, ftest: { ...a.ftest, use: false } }, ITEMS, NORMS, today), null, 'Keep');
  assert.equal(testedRoutine({ ...a, ftest: { use: true, results: {} } }, ITEMS, NORMS, today), null, 'no results');
  assert.equal(testedRoutine({ ...a, birth_year: null }, ITEMS, NORMS, today), 'full-body-3', 'age unknown: the 30s row');
  assert.equal(testedRoutine(undefined, ITEMS, NORMS, today), null);
});
