// A fitness level from a fitness test (Dec 2026): each result lands in a
// band, Starting, Building or Strong, for the person's sex and age
// (content/fitness_test.py NORMS), and the bands make one level. The level
// then picks the ready-made routine that fits, through the same rule setup
// uses (lib/setup.js pickRoutine). It is a rough guide, never a diagnosis.
// Pure; fitnessLevel.test.js.
import { isExperienced, runningRoutine, daysAWeek } from './splitFit.js';
import { gateOn, screeningResult } from './safety.js';
import { pickRoutine } from './setup.js';

export const LEVELS = ['starting', 'building', 'strong'];
/** The age used when the age is not known: the middle of the tables. */
const DEFAULT_AGE = 30;

/** The [lowest age, Building from, Strong from] row for `age`. */
function bandRow(bands, age) {
  let row = bands[0];
  for (const b of bands) if (age >= b[0]) row = b;
  return row;
}

/** 0 (Starting), 1 (Building) or 2 (Strong) for one result on one sex's
 * table. An easier move than the table's counts one band lower per step
 * easier; a harder one, one band higher. */
function bandOn(norm, item, result, age) {
  const [, building, strong] = bandRow(norm.bands, age);
  const raw = result.value >= strong ? 2 : result.value >= building ? 1 : 0;
  const at = item.moves.indexOf(result.move);
  // A harder move lifts the band only when it reached Building on the
  // table: one or two full push-ups are not Building.
  const shift = at < 0 ? 0 : Math.min(norm.norm_move - at, raw >= 1 ? 2 : 0);
  return Math.max(0, Math.min(2, raw + shift));
}

/** The band of one result, or null when there is no table for it. An
 * unknown sex takes the lower of the two bands (the careful guess). */
export function bandFor(key, result, items, norms, { sex = null, age = null } = {}) {
  const item = (items || []).find((i) => i.key === key);
  const table = norms?.[key];
  if (!item || !table || !result || !Number.isFinite(result.value)) return null;
  const years = Number.isFinite(age) && age > 0 ? age : DEFAULT_AGE;
  const sexes = sex === 'male' || sex === 'female' ? [sex] : ['male', 'female'];
  const found = sexes.filter((s) => table[s]).map((s) => bandOn(table[s], item, result, years));
  return found.length ? Math.min(...found) : null;
}

/** The level for a test's results: { level, bands: { key: 0-2 } }, or null
 * when no result has a table. The level is the average band, so one weak
 * move pulls Strong down to Building but not to Starting. */
export function fitnessLevel(results, items, norms, who = {}) {
  const bands = {};
  for (const [key, r] of Object.entries(results || {})) {
    const b = bandFor(key, r, items, norms, who);
    if (b != null) bands[key] = b;
  }
  const list = Object.values(bands);
  if (!list.length) return null;
  const avg = list.reduce((s, b) => s + b, 0) / list.length;
  // Strong needs two moves or more and none at Starting, so one result
  // alone never moves someone up a plan.
  const strong = avg >= 1.5 && list.length >= 2 && !list.includes(0);
  const level = strong ? 'strong' : avg >= 0.5 ? 'building' : 'starting';
  return { level, bands };
}

/** The experience a level means for the routine pick. Starting is a new
 * person's plan whatever they said; Strong is a plan for people who have
 * trained; Building keeps what they said. With beginner_only on (the
 * safety check), always the new person's plan. */
export function experienceFor(level, said, { beginnerOnly = false } = {}) {
  if (beginnerOnly || level === 'starting') return 'new';
  if (level === 'strong') return 'some';
  return said === 'some' ? 'some' : 'new';
}

/** The routine id that fits the setup answers and the level. */
export function routineForLevel({ where = 'gym', days = 3, experience = 'new' } = {}, level, opts = {}) {
  return pickRoutine({ where, days, experience: experienceFor(level, experience, opts) });
}

/** Is the test offered in setup? Not when the safety check was skipped, nor
 * when an answer asks for a doctor's OK first or for pregnancy-safe
 * training: those people can still find it on Stats later, with its note. */
export function testInSetup(screening, gender = null) {
  if (!screening) return false;
  const { gates } = screeningResult(screening, gender);
  return !gates.needs_clearance && !gates.pregnancy_safe;
}

/** Sex and age for the tables from the saved profile. */
export function whoFrom(data, today) {
  const p = data?.profile || {};
  const year = Number(String(p.date_of_birth || '').slice(0, 4));
  const age = year > 1900 ? Number(today.slice(0, 4)) - year : null;
  return { sex: p.gender === 'male' || p.gender === 'female' ? p.gender : null, age };
}

/** After a test outside setup: { level, bands, routine } where `routine`
 * is the id that fits, or null when it is the one running already (or
 * nothing is running). */
export function suggestionAfterTest(data, content, results, today) {
  const FT = content.training.fitness_test;
  const lvl = fitnessLevel(results, FT.items, FT.norms, whoFrom(data, today));
  if (!lvl) return null;
  const now = runningRoutine(data, content);
  const where = now?.place === 'home' ? 'home' : 'gym';
  const id = routineForLevel(
    { where, days: daysAWeek(data, content), experience: isExperienced(data, today) ? 'some' : 'new' },
    lvl.level,
    // A doctor's OK still to come, or pregnancy: never a step up.
    { beginnerOnly: ['beginner_only', 'needs_clearance', 'pregnancy_safe'].some((g) => gateOn(data, g, today)) },
  );
  return { ...lvl, routine: now && id !== now.id ? id : null };
}

/** The test's items in setup, in content order (fitnessLevel.test.js
 * checks these against content/fitness_test.py). */
export const TEST_KEYS = ['pushups', 'squats', 'plank'];

/** The setup screens for the test, pushed just before Done: none when it
 * is not offered, the offer alone until the person starts it, then one
 * screen per move and the result. Answers live in `a.ftest`:
 * { taking: true, results: { key: { value, move } }, use, routine }. */
export function testSteps(a = {}, keys = TEST_KEYS) {
  if (!testInSetup(a.screening, a.gender ?? null)) return [];
  if (!a.ftest?.taking) return ['ftest'];
  return ['ftest', ...keys.map((k) => `ftest_${k}`), 'ftest_result'];
}

/** The plan "Use this plan" means for the setup answers as they are now,
 * or null: worked out again at the end, so going back and changing the
 * days, the place, the age or a safety answer can't leave an old pick. */
export function testedRoutine(a = {}, items, norms, today) {
  if (a.ftest?.use !== true || !testInSetup(a.screening, a.gender ?? null)) return null;
  const age = a.birth_year ? Number(today.slice(0, 4)) - Number(a.birth_year) : null;
  const lvl = fitnessLevel(a.ftest.results, items, norms, { sex: a.gender ?? null, age });
  if (!lvl) return null;
  const minor = Number.isFinite(age) && age < 18;
  const beginnerOnly = minor || screeningResult(a.screening, a.gender ?? null).gates.beginner_only;
  return routineForLevel(a, lvl.level, { beginnerOnly });
}
