// First-time setup (E5-S2, E4-S7).
import assert from 'node:assert/strict';
import test from 'node:test';

import { emptyData } from './data.js';
import { macroTargets } from './macros.js';
import { activeBlock } from './plan.js';
import { activityFor, bodyComplete, bodyErrors, finishSetup, needsSetup, pickRoutine, questsOffForNew, settleSetup, setupGoalDate, skipSetup } from './setup.js';
import { QUESTIONS, gateOn, kcalHidden } from './safety.js';
import { content } from './testContent.js';

const TODAY = '2026-11-10';
const BODY = { gender: 'male', birth_year: 1996, height_cm: 178, weight_kg: 84 };

test('only a fresh phone sees setup', () => {
  const d = emptyData(content);
  assert.equal(needsSetup(d), true);
  assert.equal(needsSetup({ ...d, profile: { height_cm: 180 } }), false);
  assert.equal(needsSetup({ ...d, workouts: [{ id: 1 }] }), false);
  assert.equal(needsSetup({ ...d, body_logs: [{ id: 1 }] }), false);
  assert.equal(needsSetup(skipSetup(d, TODAY)), false);
});

test('the plan picked for me: a 12-row table', () => {
  const rows = [
    [{ where: 'home', days: 3, experience: 'new' }, 'home-3'],
    [{ where: 'home', days: 5, experience: 'some' }, 'home-3'],
    [{ where: 'gym', days: 2, experience: 'new' }, 'starter-2'],
    [{ where: 'gym', days: 3, experience: 'new' }, 'starter-3'],
    [{ where: 'gym', days: 4, experience: 'new' }, 'starter-3'], // 4 days + new: full body, walk the rest
    [{ where: 'gym', days: 5, experience: 'new' }, 'starter-3'],
    [{ where: 'gym', days: 2, experience: 'some' }, 'full-body-2'],
    [{ where: 'gym', days: 3, experience: 'some' }, 'full-body-3'],
    [{ where: 'gym', days: 4, experience: 'some' }, 'upper-lower-4'],
    [{ where: 'gym', days: 5, experience: 'some' }, 'ul-ppl-5'],
    [{ where: 'gym', days: 6, experience: 'some' }, 'ul-ppl-5'],
    [{}, 'starter-3'],
  ];
  for (const [answers, id] of rows) assert.equal(pickRoutine(answers), id, JSON.stringify(answers));
  const ids = new Set(content.training.routines.map((r) => r.id));
  for (const [, id] of rows) assert.ok(ids.has(id), `${id} is a real routine`);
});

test('a goal date at 0.5% of body weight a week', () => {
  assert.equal(setupGoalDate(84, 80, TODAY), '2027-01-16'); // 4 kg at 0.42 kg a week: 67 days
  assert.equal(setupGoalDate(84, 90, TODAY), null);
  assert.equal(setupGoalDate(null, 80, TODAY), null);
});

const ALL_NO = Object.fromEntries(QUESTIONS.map((q) => [q.key, false]));

test('full answers: profile, goal, routine from today, kcal shown', () => {
  const d = finishSetup(emptyData(content), content, { ...BODY, goal: 'recomp', goal_kg: 80, where: 'gym', days: 4, experience: 'some', screening: ALL_NO }, TODAY);
  assert.equal(d.profile.gender, 'male');
  assert.equal(d.goals.at(-1).direction, 'recomp');
  assert.equal(d.goals.at(-1).target_date, '2027-01-16');
  assert.equal(activeBlock(d).template_id, 'upper-lower-4');
  assert.equal(activeBlock(d).started_on, TODAY);
  assert.equal(d.safety.hide_kcal, false);
  assert.deepEqual(d.setup, { done_on: TODAY, routine: 'upper-lower-4', days: 4, experience: 'some', needs_body: false, skipped: false, welcome_due: true });
  const m = macroTargets(d, content.nutrition, TODAY);
  assert.equal(m.source, 'profile');
  assert.equal(m.mode, 'recomp');
  assert.equal(m.protein, 176, '2.2 g/kg of the 80 kg goal');
});

test('skipping the body screen hides kcal and leaves a note until the profile is filled', () => {
  let d = finishSetup(emptyData(content), content, { goal: 'lose', where: 'home' }, TODAY);
  assert.equal(d.safety.hide_kcal, true);
  assert.equal(d.setup.needs_body, true);
  assert.equal(d.goals[0].direction, 'lose');
  assert.equal(activeBlock(d).template_id, 'home-3');
  assert.equal(settleSetup(d), d, 'nothing changes while the profile is empty');
  d = { ...d, profile: { gender: 'female', date_of_birth: '1999-01-01', height_cm: 165 } };
  const settled = settleSetup(d);
  assert.equal(settled.safety.hide_kcal, false);
  assert.equal(settled.setup.needs_body, false);
});

test('skip all: nothing set, kcal hidden', () => {
  const d = skipSetup(emptyData(content), TODAY);
  assert.equal(d.profile, null);
  assert.equal(d.safety.hide_kcal, true);
  assert.equal(d.setup.skipped, true);
});

test('impossible body facts are caught at the boundaries (QA-06)', () => {
  const e = (a) => Object.keys(bodyErrors(a, TODAY)).sort();
  assert.deepEqual(e({ birth_year: 2010 }), [], 'age 16 is in');
  assert.deepEqual(e({ birth_year: 2011 }), ['birth_year'], 'age 15 is out');
  assert.deepEqual(e({ birth_year: 2015 }), ['birth_year'], 'QA repro: age 11');
  assert.deepEqual(e({ birth_year: 1936 }), [], 'age 90 is in');
  assert.deepEqual(e({ birth_year: 1935 }), ['birth_year']);
  assert.deepEqual(e({ height_cm: 17.8 }), ['height_cm'], 'QA repro: 17.8 for 178');
  assert.deepEqual(e({ height_cm: 120 }), []);
  assert.deepEqual(e({ height_cm: 231 }), ['height_cm']);
  assert.deepEqual(e({ weight_kg: 6 }), ['weight_kg'], 'QA repro: 6 kg');
  assert.deepEqual(e({ weight_kg: 35 }), []);
  assert.deepEqual(e({ weight_kg: 251 }), ['weight_kg']);
  assert.deepEqual(e({ weight_kg: 84, goal_kg: 84 }), ['goal_kg'], 'a goal at your weight is not a cut');
  assert.deepEqual(e({ weight_kg: 84, goal_kg: 30 }), ['goal_kg']);
  assert.deepEqual(e({ weight_kg: 84, goal_kg: 78 }), []);
});

test('out-of-range facts never become targets', () => {
  assert.equal(bodyComplete({ ...BODY, weight_kg: 6 }, TODAY), false);
  const d = finishSetup(emptyData(content), content, { ...BODY, weight_kg: 6, goal: 'lose' }, TODAY);
  assert.equal(d.safety.hide_kcal, true, 'kcal hidden, never Yusuf\'s plan numbers');
  assert.equal(d.setup.needs_body, true);
});

test('under 18: no deficit, whatever goal was picked', () => {
  const d = finishSetup(emptyData(content), content, { ...BODY, birth_year: 2009, weight_kg: 70, goal: 'lose', goal_kg: 62 }, TODAY);
  assert.equal(d.setup.minor, true);
  assert.equal(d.goals.at(-1).direction, 'maintain');
  const m = macroTargets(d, content.nutrition, TODAY);
  assert.notEqual(m.mode, 'lose');
  assert.ok(m.kcal >= m.tdee - 1, `kcal ${m.kcal} is maintenance (tdee ${m.tdee})`);
});

test('setup saves the level: new is beginner, some experience is intermediate', () => {
  const base = { gender: 'male', birth_year: 1995, height_cm: 178, weight_kg: 80, goal: 'maintain' };
  assert.equal(finishSetup(emptyData(content), content, { ...base, experience: 'new' }, '2026-11-11').settings.training.level, 'beginner');
  assert.equal(finishSetup(emptyData(content), content, { ...base, experience: 'some', screening: ALL_NO }, '2026-11-11').settings.training.level, 'intermediate');
});

test('setup keeps the weight as the first weigh-in, the name and the training time (UX-30, UX-31)', () => {
  const d = finishSetup(emptyData(content), content, { ...BODY, goal: 'lose', name: '  Omar Ali ', session_time: '18:30' }, TODAY);
  assert.equal(d.body_logs.length, 1);
  assert.equal(d.body_logs[0].weight_kg, BODY.weight_kg);
  assert.equal(d.body_logs[0].log_date, TODAY);
  assert.equal(d.profile.name, 'Omar Ali');
  assert.equal(d.settings.times.session_time, '18:30');
  // Skipped body step: no weigh-in, the name is still kept, a bad time is dropped.
  const s = finishSetup(emptyData(content), content, { goal: 'lose', name: 'Omar', session_time: '25:00' }, TODAY);
  assert.equal(s.body_logs.length, 0);
  assert.equal(s.profile.name, 'Omar');
  assert.equal(s.settings?.times?.session_time, undefined);
});

test('setup without the safety check is gated: maintenance calories, kcal hidden', () => {
  const d = finishSetup(emptyData(content), content, { ...BODY, goal: 'lose', goal_kg: 80, where: 'gym', days: 3, experience: 'new' }, TODAY);
  assert.equal(d.safety.skipped, true);
  assert.equal(gateOn(d, 'no_deficit', TODAY), true);
  assert.equal(kcalHidden(d), true);
  const m = macroTargets(d, content.nutrition, TODAY);
  assert.equal(m.mode, 'maintain');
  assert.equal(m.deficit, 0);
  assert.ok(m.gated.includes('no_deficit'));
  // Skip everything: gated too.
  const s2 = skipSetup(emptyData(content), TODAY);
  assert.equal(gateOn(s2, 'protein_cap', TODAY), true);
  assert.equal(s2.safety.skipped, true);
});

// TRAIN-1: the job question picks the activity level.
test('the job and training days pick the activity level', () => {
  assert.deepEqual(['desk', 'feet', 'manual', undefined].map((j) => activityFor(j, 3)), ['light', 'light', 'moderate', 'light']);
  assert.deepEqual(['desk', 'feet', 'manual', undefined].map((j) => activityFor(j, 4)), ['light', 'moderate', 'active', 'light']);
  assert.equal(activityFor('manual', 5), 'active');
  assert.equal(activityFor('nonsense', 5), 'light');
});

test('setup saves the job and its activity level; a desk job eats less than a manual one', () => {
  const run = (job) => finishSetup(emptyData(content), content, { ...BODY, goal: 'maintain', where: 'gym', days: 4, experience: 'some', job, screening: ALL_NO }, TODAY);
  const desk = run('desk');
  assert.equal(desk.profile.activity_level, 'light');
  assert.equal(desk.profile.job, 'desk');
  const manual = run('manual');
  assert.equal(manual.profile.activity_level, 'active');
  assert.ok(macroTargets(desk, content.nutrition, TODAY).kcal < macroTargets(manual, content.nutrition, TODAY).kcal);
  // Skipped: the careful guess, and no job is stored.
  const skipped = run(undefined);
  assert.equal(skipped.profile.activity_level, 'light');
  assert.equal('job' in skipped.profile, false);
});

test('a man in setup is not asked about pregnancy, and is not gated by it', () => {
  const sixNo = { ...ALL_NO };
  delete sixNo.pregnant;
  delete sixNo.breastfeeding;
  const man = finishSetup(emptyData(content), content, { ...BODY, gender: 'male', goal: 'lose', screening: sixNo }, TODAY);
  assert.equal(man.safety.gates.no_deficit, false);
  const woman = finishSetup(emptyData(content), content, { ...BODY, gender: 'female', goal: 'lose', screening: sixNo }, TODAY);
  assert.equal(woman.safety.gates.no_deficit, true, 'a woman who never answered it is gated');
});

// Design laws plan #14: Quests start off for a new install only.
test('setup turns Quests off for a new install and leaves anyone else alone', () => {
  const fresh = emptyData(content);
  assert.equal(finishSetup(fresh, content, { goal: 'lose', days: 3 }, '2026-11-22').settings.modules.quests, false);
  assert.equal(skipSetup(fresh, '2026-11-22').settings.modules.quests, false);
  const ticked = { ...fresh, bonus_logs: [{ id: 1, log_date: '2026-11-01', task_key: 'extra_walk', points: 10 }] };
  assert.equal(questsOffForNew(ticked), ticked);
  const chose = { ...fresh, settings: { ...fresh.settings, modules: { ...fresh.settings.modules, quests: true } } };
  assert.equal(questsOffForNew(chose), chose);
});

test('the fitness test in setup: its results are saved, "Use this plan" picks the routine', () => {
  const clear = Object.fromEntries(QUESTIONS.map((q) => [q.key, false]));
  const results = { pushups: { value: 30, move: 'Push-up' }, squats: { value: 45, move: 'Bodyweight Squat' } };
  const a = { ...BODY, goal: 'recomp', where: 'gym', days: 3, experience: 'new', screening: clear };
  const used = finishSetup(emptyData(content), content, { ...a, ftest: { taking: true, results, use: true, routine: 'full-body-3' } }, TODAY);
  assert.equal(activeBlock(used).template_id, 'full-body-3');
  assert.equal(used.settings.training.level, 'intermediate');
  assert.equal(used.setup.routine, 'full-body-3');
  assert.deepEqual(used.fitness_tests, [{ date: TODAY, results }]);
  const kept = finishSetup(emptyData(content), content, { ...a, ftest: { taking: true, results, use: false, routine: 'full-body-3' } }, TODAY);
  assert.equal(activeBlock(kept).template_id, 'starter-3', 'Keep: the plan from the answers');
  assert.equal(kept.settings.training.level, 'beginner');
  assert.equal(kept.fitness_tests.length, 1, 'the results are kept either way');
  const bad = finishSetup(emptyData(content), content, { ...a, ftest: { use: true, routine: 'no-such-plan', results: { pushups: { value: -4 } } } }, TODAY);
  assert.equal(activeBlock(bad).template_id, 'starter-3', 'an unknown routine falls back');
  assert.ok(!bad.fitness_tests?.length, 'nothing valid, nothing saved');
  const none = finishSetup(emptyData(content), content, a, TODAY);
  assert.ok(!none.fitness_tests?.length);
});

<<<<<<< Updated upstream
=======
test('setup keeps the minute it finished, for a calm day 0 (T-08)', () => {
  assert.equal(finishSetup(emptyData(content), content, { ...BODY }, TODAY, { nowMinutes: 1260 }).setup.done_min, 1260);
  assert.equal('done_min' in finishSetup(emptyData(content), content, { ...BODY }, TODAY).setup, false);
});

>>>>>>> Stashed changes
test('beginner-only answers always get a starter routine, whatever experience was said (T-01)', () => {
  const some = { ...BODY, goal: 'lose', where: 'gym', days: 4, experience: 'some' };
  assert.equal(pickRoutine(some, { beginnerOnly: true }), 'starter-3');
  assert.equal(pickRoutine({ ...some, days: 2 }, { beginnerOnly: true }), 'starter-2');
  assert.equal(pickRoutine(some), 'upper-lower-4');
  const yes = (key) => ({ ...ALL_NO, [key]: true });
  for (const key of ['pregnant', 'heart', 'injury', 'bp_meds']) {
    const d = finishSetup(emptyData(content), content, { ...some, gender: 'female', screening: yes(key) }, TODAY);
    assert.equal(d.setup.routine, 'starter-3', key);
  }
  // Under 18, or the safety check skipped: a starter too.
  assert.equal(finishSetup(emptyData(content), content, { ...some, birth_year: 2010, screening: ALL_NO }, TODAY).setup.routine, 'starter-3');
  assert.equal(finishSetup(emptyData(content), content, { ...some }, TODAY).setup.routine, 'starter-3');
  assert.equal(finishSetup(emptyData(content), content, { ...some, screening: yes('heart') }, TODAY).settings.training.level, 'beginner');
  // All "no": what they said still counts.
  assert.equal(finishSetup(emptyData(content), content, { ...some, screening: ALL_NO }, TODAY).setup.routine, 'upper-lower-4');
});
