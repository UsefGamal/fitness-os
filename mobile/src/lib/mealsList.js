// The Meals list (red-team 3b, option A): one row per meal and one sheet
// with every action. Pure helpers, so the row's second line and the
// sheet's actions are decided in one tested place.
import { formatShoppingQty, parseShoppingUnit } from './shopping.js';

const NBSP = '\u00a0';

/** "13:30–15:00" -> "13:30": the row shows when the meal starts. */
export function startTime(window) {
  if (!window) return '';
  return String(window).split(/\s*[–—-]\s*/)[0].trim();
}

/**
 * The muted second lines under a meal's name, newest state first.
 * Each is { key, vars } for t().
 *   custom   something else was eaten instead
 *   leftover tonight is yesterday's second portion
 *   swapped  a library meal replaced the plan meal
 *   cooked   this one is cooked twice, tomorrow is the leftover
 */
export function rowNotes({ custom = false, leftover = null, swapped = false, planName = '', cooked = false }) {
  const out = [];
  // Cooked twice still holds when something else was eaten: tomorrow's
  // leftover stays planned, so the note stays too.
  if (custom) out.push({ key: 'meals.ateOther', vars: {} });
  else if (leftover) out.push({ key: 'cook.from', vars: { day: leftover } });
  else if (swapped) out.push({ key: 'meals.planMeal', vars: { name: planName } });
  if (cooked) out.push({ key: 'cook.note', vars: {} });
  return out;
}

/**
 * The grey actions in a meal's sheet, in order. Swap is the filled button
 * above them and is offered whenever the plan meal shows (not custom).
 *   custom: change, back (to the plan meal), undoCook?, add
 *   plan:   recipe?, back (when swapped or a leftover), cook?, undoCook?, add, other
 */
export function sheetActions({ custom = false, hasRecipe = false, swapped = false, leftover = false, canCook = false, cooked = false, cookUndoable = false }) {
  const undo = cooked && cookUndoable ? ['undoCook'] : [];
  if (custom) return ['change', 'back', ...undo, 'add'];
  const out = [];
  if (hasRecipe) out.push('recipe');
  if (swapped || leftover) out.push('back');
  if (canCook && !leftover) out.push('cook');
  out.push(...undo, 'add', 'other');
  return out;
}

/** The "Add something else" chooser: food always, a supplement, and
 * yesterday's meals again when there is something to copy. */
export function addChoices({ canRepeat = false }) {
  return ['food', 'supplement', ...(canRepeat ? ['repeat'] : [])];
}

/**
 * One ingredient line in the meal sheet: its name and the amount to use,
 * already scaled ("olive_oil_8g" x1.5 -> "Olive oil", "12 g"). Counted
 * foods without a unit show "×2" only when there is more or less than one.
 * The space before a unit never breaks.
 */
export function ingredientLine(key, units = 1, names = {}) {
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  if (names[key]) return { name: cap(names[key]), amount: units === 1 ? '' : formatShoppingQty(units, 'unit') };
  const [base, qty, unit] = parseShoppingUnit(key);
  const name = cap(names[base] || base.replace(/_/g, ' '));
  const total = qty * units;
  if (unit === 'unit' && total === 1) return { name, amount: '' };
  return { name, amount: formatShoppingQty(total, unit).replace(' ', NBSP) };
}

/**
 * What to put back when a ticked "ate something else" row is unticked
 * (the tick clears it): the same fields, for an Undo.
 */
export function customUndo(log) {
  if (!log?.custom) return null;
  return { completed: Boolean(log.completed), custom: log.custom, eaten: log.eaten ?? null };
}
