// The weekly target check (TARGET-1: COACH-8, BIZ-8, DA-3), both ways (UX
// compare, Dec 2026). After three weeks where the weight trend held flat
// while most meals were ticked and extras stayed small, Home offers to
// adjust the calories down by 100-150 kcal a day. When the trend fell
// faster than 1% of body weight a week (0.5% on a recomp), it offers the
// same step up instead. The person confirms each time; nothing changes by
// itself. At most once every three weeks, and
// never with a safety limit on, calories hidden, under 18 or in Ramadan
// (psychology review). The words say "adjust", never "stalled". Pure;
// targetCheck.test.js.
import { addDays, daysBetween } from './dates.js';
import { allExtras } from './foodExtras.js';
import { trendSeries } from './progress.js';
import { ramadanActive } from './ramadan.js';
import { gatesOn, isMinorNow, kcalHidden } from './safety.js';

export const WINDOW_DAYS = 21;
export const FLAT_KG = 0.3; // the trend moved less than this in 3 weeks
export const MIN_WEIGH_INS = 6;
export const MEALS_SHARE = 0.8;
export const STEP_SMALL = 100;
export const STEP_BIG = 150;
export const BIG_FROM_TDEE = 2500;
// Faster than this share of body weight a week is too fast to keep up.
export const FAST_SHARE = { lose: 0.01, recomp: 0.005 };
// Extras above this share of the target mean the plan isn't what was eaten.
export const EXTRAS_SHARE = 0.1;

const openGoal = (data) => {
  const goals = Array.isArray(data?.goals) ? data.goals : [];
  for (let i = goals.length - 1; i >= 0; i -= 1) if (!goals[i].ended_on) return goals[i];
  return null;
};

/** The current goal's adjustments, newest last: [{ on, kcal }]. */
export function adjustments(data) {
  const list = openGoal(data)?.kcal_adjust;
  return Array.isArray(list) ? list.filter((a) => a && Number.isFinite(a.kcal) && typeof a.on === 'string') : [];
}

/** The sum of the adjustments, in kcal a day (negative is less). */
export function adjustTotal(data) {
  return adjustments(data).reduce((s, a) => s + a.kcal, 0);
}

/** Did the trend hold within FLAT_KG over the last three weeks, with
 * enough weigh-ins to say so? */
export function trendFlat(logs, today) {
  const from = addDays(today, -WINDOW_DAYS);
  const series = trendSeries(logs || []).filter((p) => p.date >= from && p.date <= today);
  if (series.length < MIN_WEIGH_INS || daysBetween(series[0].date, series[series.length - 1].date) < 14) return false;
  const ys = series.map((p) => p.trend);
  return Math.max(...ys) - Math.min(...ys) < FLAT_KG;
}

/** How fast the trend fell over the last three weeks, in kg a week
 * (negative when it rose), or null without enough weigh-ins. */
export function weeklyLoss(logs, today) {
  const from = addDays(today, -WINDOW_DAYS);
  const series = trendSeries(logs || []).filter((p) => p.date >= from && p.date <= today);
  if (series.length < MIN_WEIGH_INS) return null;
  const first = series[0];
  const last = series[series.length - 1];
  const span = daysBetween(first.date, last.date);
  return span < 14 ? null : ((first.trend - last.trend) * 7) / span;
}

/** Extra foods (on top of meals, and the Extra slot) a day over the last
 * three weeks, in kcal. */
export function extrasPerDay(data, today) {
  const from = addDays(today, -WINDOW_DAYS + 1);
  return allExtras(data).filter((e) => e.log_date >= from && e.log_date <= today).reduce((s, e) => s + e.kcal, 0) / WINDOW_DAYS;
}

/** The share of plan meals eaten over the last three weeks (0-1). A slot
 * logged as "Other food" is not the plan's meal, so it doesn't count: the
 * check can't offer a cut while the plan isn't what was eaten (UX review,
 * 3 Dec 2026). */
export function mealsShare(data, slots, today) {
  const from = addDays(today, -WINDOW_DAYS + 1);
  const ticked = (data.meal_logs || []).filter((m) => m.completed && !m.custom && m.log_date >= from && m.log_date <= today && slots.includes(m.meal_slot)).length;
  return slots.length ? ticked / (slots.length * WINDOW_DAYS) : 0;
}

/** 150 kcal for a bigger TDEE, else 100. */
export function stepFor(tdeeKcal) {
  return tdeeKcal >= BIG_FROM_TDEE ? STEP_BIG : STEP_SMALL;
}

/** Is the check due today? `targets` is macroTargets(...) for today;
 * `slots` the plan's meal slots; `minKcal` the floor for this person.
 * @returns {{ dir: 'down' | 'up', step: number, kg?: number } | null} */
export function targetCheckDue(data, { targets, slots, minKcal, today }) {
  const g = openGoal(data);
  const dir = g?.direction || 'lose';
  if (!g || (dir !== 'lose' && dir !== 'recomp')) return null;
  if (!targets || targets.source === 'plan' || targets.mode !== dir) return null;
  if (kcalHidden(data) || isMinorNow(data, today)) return null;
  // At most once every three weeks: since the goal started, the last
  // adjustment, and the last "Keep as is".
  const last = [g.set_on, ...adjustments(data).map((a) => a.on), g.kcal_check_kept_on].filter(Boolean).sort().pop();
  if (last && daysBetween(last, today) < WINDOW_DAYS) return null;
  const step = stepFor(targets.tdee);
  // Up: losing too fast. Never past maintenance; a safety limit or Ramadan
  // doesn't stop eating more.
  const loss = weeklyLoss(data.body_logs, today);
  const weight = targets.weight || data.body_logs?.[data.body_logs.length - 1]?.weight_kg;
  // Not in a cut's first four weeks: the early drop is mostly water.
  const settled = !g.set_on || daysBetween(g.set_on, today) >= 28;
  if (settled && loss != null && weight && loss > weight * FAST_SHARE[dir]) {
    const up = Math.min(step, Math.round((targets.deficit || 0) / 50) * 50);
    return up >= 50 ? { dir: 'up', step: up, kg: Math.round(loss * 10) / 10 } : null;
  }
  if (ramadanActive(data, today) || gatesOn(data, today).length) return null;
  if (!trendFlat(data.body_logs, today)) return null;
  if (mealsShare(data, slots, today) < MEALS_SHARE) return null;
  // Extras count: a flat trend with plenty eaten on top isn't the plan's fault.
  if (extrasPerDay(data, today) > targets.kcal * EXTRAS_SHARE) return null;
  // Already at the safe deficit (the 25% cap): a cut would do nothing. With
  // no goal date (or a passed one) the target already sits at the safe pace.
  if ((targets.reasons || []).some((r) => r === 'capped' || r === 'no_pace' || r === 'date_passed')) return null;
  if (targets.kcal - step < minKcal) return null;
  return { dir: 'down', step };
}

const withGoal = (data, fn) => {
  const g = openGoal(data);
  if (!g) return data;
  return { ...data, goals: data.goals.map((x) => (x === g ? fn(x) : x)) };
};

/** "Lower by N kcal": one more adjustment on the current goal. */
export function lowerTarget(data, step, today) {
  return withGoal(data, (g) => ({ ...g, kcal_adjust: [...adjustments(data), { on: today, kcal: -Math.abs(step) }] }));
}

/** "Raise by N kcal": losing faster than is safe to keep up. */
export function raiseTarget(data, step, today) {
  return withGoal(data, (g) => ({ ...g, kcal_adjust: [...adjustments(data), { on: today, kcal: Math.abs(step) }] }));
}

/** "Keep as is": not asked again for three weeks. */
export function keepTarget(data, today) {
  return withGoal(data, (g) => ({ ...g, kcal_check_kept_on: today }));
}

/** Undo the newest adjustment (Meals, "Undo"), and don't ask again for
 * three weeks, so the card doesn't come straight back. */
export function undoAdjustment(data, today) {
  const list = adjustments(data);
  return withGoal(data, (g) => {
    const { kcal_adjust: _drop, ...rest } = g;
    return { ...rest, ...(list.length > 1 ? { kcal_adjust: list.slice(0, -1) } : {}), kcal_check_kept_on: today };
  });
}

/** Undo every adjustment on the current goal. */
export function clearAdjustments(data) {
  return withGoal(data, (g) => {
    const { kcal_adjust: _drop, ...rest } = g;
    return rest;
  });
}
