// More than one food per meal (UX-13): extra foods eaten on top of a meal
// (the plan meal or "something else"), and an Extra slot for food outside
// any meal. Plus "repeat yesterday": copy yesterday's meals and extras onto
// a day, all of them or the ones picked. Stored as an additive key,
// data.food_extras = [{ id, log_date, meal_slot, name, kcal, protein, carbs?, fat? }],
// like my_foods, so older backups and builds still read the data; no schema
// bump. Pure; foodExtras.test.js.
import { mealLog, setMeal } from './data.js';
import { cleanFood, rememberFood } from './myFoods.js';

export const EXTRA_SLOT = 'extra';
export const MAX_EXTRAS_A_DAY = 30;
const MACROS = ['kcal', 'protein', 'carbs', 'fat'];

/** Every extra food, each checked like a typed one (cleanFood), so an old or
 * edited file can't bring in nonsense numbers. */
export function allExtras(data) {
  if (!Array.isArray(data?.food_extras)) return [];
  const out = [];
  for (const e of data.food_extras) {
    if (!e || typeof e.log_date !== 'string' || typeof e.meal_slot !== 'string') continue;
    const clean = cleanFood(e);
    if (clean) out.push({ id: e.id, log_date: e.log_date, meal_slot: e.meal_slot, ...clean });
  }
  return out;
}

/** Extra foods on a date, in the order they were added; one slot with `slot`. */
export function extrasOn(data, date, slot) {
  return allExtras(data).filter((e) => e.log_date === date && (slot == null || e.meal_slot === slot));
}

const same = (e) => `${String(e.name || '').toLowerCase()}|${e.kcal}|${e.protein}`;
const nextId = (rows) => rows.reduce((m, r) => Math.max(m, Number(r.id) || 0), 0) + 1;

/** Add a food to a meal (or the Extra slot). A named food is remembered in My foods. */
export function addExtra(data, date, slot, food) {
  const clean = cleanFood(food);
  if (!clean || extrasOn(data, date).length >= MAX_EXTRAS_A_DAY) return data;
  const rows = allExtras(data);
  const next = { ...data, food_extras: [...rows, { id: nextId(rows), log_date: date, meal_slot: slot, ...clean }] };
  return clean.name ? rememberFood(next, clean) : next;
}

export function removeExtra(data, id) {
  const rows = allExtras(data);
  return rows.some((e) => e.id === id) ? { ...data, food_extras: rows.filter((e) => e.id !== id) } : data;
}

/** Summed macros of a list of extras. Carbs and fat left out stay unknown (0 here). */
export function extrasTotals(list) {
  const out = { kcal: 0, protein: 0, carbs: 0, fat: 0 };
  for (const e of list) for (const k of MACROS) out[k] += Number(e[k]) || 0;
  return out;
}

/** Is any food in `list` (extras, or foods eaten in place of a meal)
 * missing its carbs or fat? Then the day's carbs and fat read low
 * (T-33), and Meals says so instead of counting the gap as 0. */
export function macrosUnknown(list) {
  return (list || []).some((f) => f && (f.carbs == null || f.fat == null));
}

/** What can be copied from `from` onto `to`: one row per slot (meal slots
 * then Extra) that has a logged meal or extras on `from`, with `open` true
 * when `to` has nothing logged in that slot yet. */
export function repeatChoices(data, from, to, slots) {
  const out = [];
  for (const slot of [...slots, EXTRA_SLOT]) {
    const log = slot === EXTRA_SLOT ? null : mealLog(data, from, slot);
    const meal = log?.completed ? log : null;
    const extras = extrasOn(data, from, slot);
    if (!meal && !extras.length) continue;
    // A meal not ticked yet is open; extras are added on top, skipping any already there.
    const there = slot === EXTRA_SLOT ? null : mealLog(data, to, slot);
    const have = new Set(extrasOn(data, to, slot).map(same));
    const newExtras = extras.filter((e) => !have.has(same(e)));
    const mealOpen = Boolean(meal) && !there?.completed;
    out.push({ slot, meal: mealOpen ? meal : null, extras: newExtras, open: mealOpen || newExtras.length > 0 });
  }
  return out;
}

/** Copy the picked slots from `from` onto `to`: the ticked meal with the
 * numbers it was eaten at (or the "something else" it was), and its extras.
 * Slots already logged on `to` are left alone, so nothing is overwritten. */
export function repeatDay(data, from, to, slots, picked) {
  const want = new Set(picked);
  let next = data;
  for (const c of repeatChoices(data, from, to, slots)) {
    if (!want.has(c.slot) || !c.open) continue;
    if (c.meal) {
      next = setMeal(next, to, c.slot, c.meal.custom
        ? { completed: true, custom: { ...c.meal.custom }, eaten: null, option_key: null }
        : { completed: true, custom: null, option_key: c.meal.option_key ?? null, eaten: c.meal.eaten ? { ...c.meal.eaten } : null });
    }
    for (const e of c.extras) {
      const rows = allExtras(next);
      next = { ...next, food_extras: [...rows, { ...e, id: nextId(rows), log_date: to }] };
    }
  }
  return next;
}
