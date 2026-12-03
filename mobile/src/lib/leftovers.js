// Cook once, eat twice (UX compare item 12): a plan meal cooked at double
// size fills the same meal tomorrow. data.leftovers = [{ from, to, slot,
// option }] where `option` is a copy of the meal as it was shown (name,
// macros, items or portions), so tomorrow's plan can't change what is in
// the fridge. Pure; leftovers.test.js.
import { setMeal } from './data.js';
import { addDays } from './dates.js';

export const LEFTOVER_KEY = 'leftover';
const KEEP = ['key', 'name', 'kcal', 'protein', 'carbs', 'fat', 'fiber', 'items', 'portions', 'photo', 'what'];
const MAX_ROWS = 200;

export function leftoverList(data) {
  return Array.isArray(data?.leftovers) ? data.leftovers.filter((l) => l && typeof l.to === 'string' && typeof l.slot === 'string' && l.option && typeof l.option === 'object') : [];
}

/** The leftover filling `slot` on `iso`, or null. */
export function leftoverOn(data, iso, slot) {
  return leftoverList(data).find((l) => l.to === iso && l.slot === slot) || null;
}

/** The leftover cooked on `iso` for `slot` (for the next day), or null. */
export function cookedTwiceOn(data, iso, slot) {
  return leftoverList(data).find((l) => l.from === iso && l.slot === slot) || null;
}

function copyOf(option) {
  const out = {};
  for (const k of KEEP) if (option?.[k] !== undefined) out[k] = option[k];
  return out;
}

/** Cook this meal twice: tomorrow's same meal becomes the leftover, picked
 * so it shows instead of the plan's. A meal can't be cooked twice from a
 * leftover itself (it would keep for days). */
export function cookTwice(data, date, slot, option) {
  if (!option || option.leftover) return data;
  const to = addDays(date, 1);
  const there = (data.meal_logs || []).find((m) => m.log_date === to && m.meal_slot === slot);
  if (there?.completed || there?.custom) return data; // tomorrow's meal is already logged
  const rows = leftoverList(data).filter((l) => !(l.to === to && l.slot === slot) && !(l.from === date && l.slot === slot));
  const next = { ...data, leftovers: [...rows, { from: date, to, slot, option: copyOf(option) }].slice(-MAX_ROWS) };
  return setMeal(next, to, slot, { option_key: LEFTOVER_KEY });
}

/** Undo: tomorrow goes back to the plan's meal, unless it was already eaten. */
export function undoCookTwice(data, date, slot) {
  const row = cookedTwiceOn(data, date, slot);
  if (!row) return data;
  const next = { ...data, leftovers: leftoverList(data).filter((l) => l !== row) };
  const log = (next.meal_logs || []).find((m) => m.log_date === row.to && m.meal_slot === slot);
  return log && log.option_key === LEFTOVER_KEY && !log.completed ? setMeal(next, row.to, slot, { option_key: null }) : next;
}

/** The plan day with each leftover added first, as option key 'leftover'. */
export function applyLeftovers(day, iso, data) {
  const rows = leftoverList(data).filter((l) => l.to === iso);
  if (!rows.length) return day;
  const meals = day.meals.map((meal) => {
    const row = rows.find((l) => l.slot === meal.slot);
    return row ? { ...meal, options: [{ ...row.option, key: LEFTOVER_KEY, leftover: true, from: row.from }, ...meal.options] } : meal;
  });
  return { ...day, meals };
}

/** For the shopping list: a meal cooked twice is bought twice on its day,
 * and its leftover buys nothing, so the amounts are right even when the
 * leftover day falls outside the list's 7 days. */
export function shoppingDay(day, iso, data) {
  const cooked = new Set(leftoverList(data).filter((l) => l.from === iso).map((l) => l.slot));
  if (!cooked.size && !day.meals.some((m) => m.options.some((o) => o.leftover))) return day;
  const double = (o) => ({ ...o, portions: o.portions ? o.portions.map((p) => ({ ...p, units: p.units * 2 })) : (o.items || []).map((key) => ({ key, units: 2 })) });
  const meals = day.meals.map((meal) => ({
    ...meal,
    options: meal.options.map((o) => (o.leftover ? { ...o, portions: [] } : cooked.has(meal.slot) ? double(o) : o)),
  }));
  return { ...day, meals };
}
