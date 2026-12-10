// First-time setup for a new phone (E5-S2, E4-S7). Only a fresh install
// sees it: anyone with a profile, a workout or a weigh-in never does, so
// a phone with data skips it. Five short screens (welcome, about you, goal,
// training, done); every one can be skipped. Pure helpers; setup.test.js.

import { logBody, setWaterGoal, waterFromWeight } from './data.js';
import { addDays } from './dates.js';
import { saveProfile } from './macros.js';
import { levelFromSetup } from './levels.js';
import { saveTest } from './fitnessTest.js';
import { routineById, startRoutine } from './routines.js';
import { BEGINNER_GATES, applyScreening, screeningResult, skipScreening } from './safety.js';
import { isTime, setTimes } from './times.js';
import { setTraining } from './training.js';

export const DAY_CHOICES = [2, 3, 4, 5];
export const GOALS = ['lose', 'recomp', 'maintain', 'gain'];
// A goal date for a cut, when someone gives a goal weight: 0.5% of body
// weight a week, the slow end of the safe band.
const SETUP_PACE = 0.005;

// What the day looks like outside training (TRAIN-1, COACH-4). With the
// training days it picks the activity level the calorie maths uses, in
// place of a flat "moderate" that is about 250 kcal too high for a desk
// job. Nobody is 'sedentary' here: everyone trains at least twice a week.
export const JOBS = ['desk', 'feet', 'manual'];

/** The activity level for a job and training days a week. An unknown job
 * counts as a desk job (the careful guess). */
export function activityFor(job, days = 3) {
  const many = Number(days) >= 4;
  if (job === 'manual') return many ? 'active' : 'moderate';
  if (job === 'feet') return many ? 'moderate' : 'light';
  return 'light';
}

export function needsSetup(data) {
  if (!data || data.setup) return false;
  return !data.profile && !(data.workouts || []).length && !(data.body_logs || []).length;
}

/** Which routine fits (E4-S7, updated after the split review of
 * 13 Nov 2026). `where` 'gym' | 'home', `days` 2-5+, `experience` 'new' |
 * 'some'. Every muscle at least twice a week: beginners get full body (2 or
 * 3 days, extra days are for walking), people who have trained get full
 * body on 2-3 days, upper / lower on 4 and upper / lower / push / pull /
 * legs on 5 or more. The ids are content/routines.py's. */
export function pickRoutine({ where = 'gym', days = 3, experience = 'new' } = {}, { beginnerOnly = false } = {}) {
  if (where === 'home') return 'home-3';
  if (beginnerOnly || experience !== 'some') return days <= 2 ? 'starter-2' : 'starter-3';
  if (days <= 2) return 'full-body-2';
  if (days === 3) return 'full-body-3';
  if (days === 4) return 'upper-lower-4';
  return 'ul-ppl-5';
}

/** Build (gain): one more set on each session's first lift, the main one. */
export function withMainSet(data) {
  const program = data.program;
  const block = program?.blocks?.find((b) => b.id === program.active_block);
  if (!block) return data;
  const sessions = block.sessions.map((s) => (s.exercises?.length ? { ...s, exercises: s.exercises.map((e, i) => (i === 0 ? { ...e, sets: (Number(e.sets) || 0) + 1 } : e)) } : s));
  return { ...data, program: { ...program, blocks: program.blocks.map((b) => (b === block ? { ...block, sessions } : b)) } };
}

/** The date a goal weight is reached at the setup pace, or null. */
export function setupGoalDate(weightKg, goalKg, today) {
  if (!(weightKg > 0) || !(goalKg > 0) || goalKg >= weightKg) return null;
  const weeks = (weightKg - goalKg) / (weightKg * SETUP_PACE);
  return addDays(today, Math.ceil(weeks * 7));
}

// Safe ranges for setup (QA-06). Outside them the field shows an error and
// Next stays off, so a typo (17.8 for 178 cm) never becomes a target.
export const LIMITS = { age: [16, 90], height_cm: [120, 230], weight_kg: [35, 250] };
// Under 18 the app never sets a calorie deficit: maintenance targets only.
export const ADULT_AGE = 18;

export function ageIn(birthYear, today) {
  return Number(today.slice(0, 4)) - Number(birthYear);
}

/** Field -> i18n key of what's wrong, for the fields filled in. */
export function bodyErrors(a, today) {
  const out = {};
  const inRange = (v, range) => Number.isFinite(Number(v)) && Number(v) >= range[0] && Number(v) <= range[1];
  if (a.birth_year != null && !inRange(ageIn(a.birth_year, today), LIMITS.age)) out.birth_year = 'setup.err.age';
  if (a.height_cm != null && !inRange(a.height_cm, LIMITS.height_cm)) out.height_cm = 'setup.err.height';
  if (a.weight_kg != null && !inRange(a.weight_kg, LIMITS.weight_kg)) out.weight_kg = 'setup.err.weight';
  if (a.goal_kg != null && a.weight_kg != null && !(a.goal_kg >= LIMITS.weight_kg[0] && a.goal_kg < a.weight_kg)) out.goal_kg = 'setup.err.goal';
  return out;
}

export function isMinor(a, today) {
  return a.birth_year != null && ageIn(a.birth_year, today) < ADULT_AGE;
}

/** Setup answers that keep a person on a beginner routine: under 18, the
 * safety check skipped (every limit on), or an answer that switches on
 * beginner_only, needs_clearance or pregnancy_safe (lib/safety.js). */
export function setupBeginnerOnly(a, today) {
  if (isMinor(a, today) || !a?.screening) return true;
  const { gates } = screeningResult(a.screening, a.gender ?? null);
  return BEGINNER_GATES.some((g) => gates[g]);
}

/** True when the answers have everything the kcal maths needs, all in the
 * safe ranges. `today` defaults to now for callers that only check presence. */
export function bodyComplete(a, today = new Date().toISOString().slice(0, 10)) {
  const errors = bodyErrors({ ...a, goal_kg: null }, today);
  return Boolean(a.gender && a.birth_year && a.height_cm > 0 && a.weight_kg > 0) && !Object.keys(errors).length;
}

/** Apply the answers. `a`: { gender, birth_year, height_cm, weight_kg,
 * goal, goal_kg, where, days, experience, job, name, session_time, session_varies, screening, ftest };
 * any may be missing (skipped). `screening` is the safety check's answers
 * ({ key: true | false }); without it every limit is on (lib/safety.js). The weight is also the first weigh-in (UX-30), the name
 * feeds the greeting and the time sets when reminders come (UX-31).
 * Skipping the body facts hides kcal until the profile is filled in. */
export function finishSetup(data, content, a, today, { nowMinutes = null } = {}) {
  let d = data;
  const body = bodyComplete(a, today);
  const minor = isMinor(a, today);
  // Under 18: no deficit, whatever was picked.
  const picked = GOALS.includes(a.goal) ? a.goal : 'maintain';
  const goal = minor && (picked === 'lose' || picked === 'recomp') ? 'maintain' : picked;
  if (body) {
    const dateOfGoal = goal === 'lose' || goal === 'recomp' ? setupGoalDate(a.weight_kg, a.goal_kg, today) : null;
    const hasGoal = dateOfGoal && a.goal_kg > 0 && !bodyErrors(a, today).goal_kg;
    d = saveProfile(d, {
      gender: a.gender,
      date_of_birth: `${a.birth_year}-07-01`,
      height_cm: Number(a.height_cm),
      activity_level: activityFor(a.job, a.days ?? 3),
      ...(JOBS.includes(a.job) ? { job: a.job } : {}),
      direction: goal,
      start_weight_kg: Number(a.weight_kg),
      goal_weight_low_kg: hasGoal ? Number(a.goal_kg) - 1 : null,
      goal_weight_high_kg: hasGoal ? Number(a.goal_kg) + 1 : null,
      goal_date: hasGoal ? dateOfGoal : null,
    }, today);
    d = { ...d, diet: { ...(d.diet || {}), plan_start_date: today } };
  } else if (a.goal) {
    d = { ...d, goals: [{ id: 'g1', set_on: today, direction: goal, start_weight_kg: null, target_low_kg: null, target_high_kg: null, target_date: null, rate_pct_bw_wk: null, ended_on: null }] };
  }
  const name = typeof a.name === 'string' ? a.name.trim().slice(0, 30) : '';
  if (name) d = { ...d, profile: { ...(d.profile || {}), name } };
  if (isTime(a.session_time)) d = setTimes(d, { session_time: a.session_time });
  if (a.session_varies === true) d = setTimes(d, { session_varies: true });
  if (a.weight_kg > 0 && !bodyErrors({ weight_kg: a.weight_kg }, today).weight_kg) d = logBody(d, { log_date: today, weight_kg: Number(a.weight_kg) });
  // The fitness test in setup (lib/fitnessLevel.js): its results are the
  // first test, and "Use this plan" picks the routine its level fits.
  const FT = content.training?.fitness_test;
  if (FT && a.ftest?.results) d = saveTest(d, today, a.ftest.results, FT.items);
  const tested = a.ftest?.use === true ? routineById(content, a.ftest.routine) : null;
  const gated = setupBeginnerOnly(a, today);
  const routine = tested ? tested.id : pickRoutine(a, { beginnerOnly: gated });
  d = startRoutine(d, content, routine, today);
  if (goal === 'gain') d = withMainSet(d);
  // A beginner-only person is a beginner everywhere: swaps, how-to, RIR line (T-01).
  d = setTraining(d, { level: gated ? 'beginner' : tested ? (tested.level === 'intermediate' ? 'intermediate' : 'beginner') : levelFromSetup(a.experience) });
  d = a.screening ? applyScreening(d, a.screening, today, a.gender ?? null) : skipScreening(d, today);
  d = questsOffForNew(d);
  // A personal water goal from the weight given (35 ml a kilo). Without a
  // weight, or with weight hidden, the 3000 ml default stays.
  const water = d.safety?.hide_weight === true || !(a.weight_kg > 0) || bodyErrors({ weight_kg: a.weight_kg }, today).weight_kg ? null : waterFromWeight(a.weight_kg, a.screening);
  if (water) d = setWaterGoal(d, water);
  return {
    ...d,
    safety: { ...(d.safety || {}), hide_kcal: body ? Boolean(d.safety?.hide_kcal) : true },
    setup: { done_on: today, ...(Number.isFinite(nowMinutes) ? { done_min: nowMinutes } : {}), routine, ...(DAY_CHOICES.includes(a.days) ? { days: a.days } : {}), ...(a.experience === 'some' || a.experience === 'new' ? { experience: a.experience } : {}), needs_body: !body, skipped: false, ...(minor ? { minor: true } : {}), welcome_due: true },
  };
}

/** New installs start with Quests off (design laws plan #14): a daily
 * "0 / 7" a person never asked for reads as a small failure. Anyone who
 * already has a quest tick, or chose a setting, keeps what they had. */
export function questsOffForNew(data) {
  const modules = data.settings?.modules || {};
  if ('quests' in modules || (data.bonus_logs || []).length) return data;
  // habits_invite: {} lets Home offer them once (FLOW-3); someone who
  // turned Quests off themselves never gets the card.
  return { ...data, settings: { ...(data.settings || {}), modules: { ...modules, quests: false }, habits_invite: {} } };
}

/** Skip everything: nothing set, kcal hidden, a "finish your setup" note. */
export function skipSetup(data, today) {
  const d = questsOffForNew(skipScreening(data, today));
  return { ...d, safety: { ...(d.safety || {}), hide_kcal: true }, setup: { done_on: today, routine: null, needs_body: true, skipped: true } };
}

/** Once the profile has what the maths needs, the note goes and kcal
 * shows again (only if setup was what hid it). */
export function settleSetup(data) {
  if (!data.setup?.needs_body) return data;
  const p = data.profile || {};
  if (!(p.gender && p.date_of_birth && p.height_cm)) return data;
  return { ...data, safety: { ...(data.safety || {}), hide_kcal: false }, setup: { ...data.setup, needs_body: false } };
}
