// The Meals list (red-team 3b, option A): one row per meal and one sheet
// with every action. Pure helpers, so the row's second line and the
// sheet's actions are decided in one tested place.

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
  if (custom) return [{ key: 'meals.ateOther', vars: {} }];
  const out = [];
  if (leftover) out.push({ key: 'cook.from', vars: { day: leftover } });
  else if (swapped) out.push({ key: 'meals.planMeal', vars: { name: planName } });
  if (cooked) out.push({ key: 'cook.note', vars: {} });
  return out;
}

/**
 * The grey actions in a meal's sheet, in order. Swap is the filled button
 * above them and is offered whenever the plan meal shows (not custom).
 *   custom: change, back (to the plan meal), add
 *   plan:   recipe?, back (when swapped or a leftover), cook?, undoCook?, add, other
 */
export function sheetActions({ custom = false, hasRecipe = false, swapped = false, leftover = false, canCook = false, cooked = false, cookUndoable = false }) {
  if (custom) return ['change', 'back', 'add'];
  const out = [];
  if (hasRecipe) out.push('recipe');
  if (swapped || leftover) out.push('back');
  if (canCook && !leftover) out.push('cook');
  if (cooked && cookUndoable) out.push('undoCook');
  out.push('add', 'other');
  return out;
}

/** The "Add something else" chooser: food always, a supplement, and
 * yesterday's meals again when there is something to copy. */
export function addChoices({ canRepeat = false }) {
  return ['food', 'supplement', ...(canRepeat ? ['repeat'] : [])];
}
