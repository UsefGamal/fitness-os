// "Your plan is ready" (Arise review, Dec 2026): what the answers made, in
// one list on the last setup screen. Every number comes from the data
// finishSetup returns; anything it can't work out is null, and its row is
// left out. Pure; planSummary.test.js.

import { waterFromWeight } from './data.js';
import { sessionMinutes } from './calendar.js';
import { macroTargets } from './macros.js';
import { activePlan } from './plan.js';
import { effectiveDay } from './planEdit.js';
import { gateOn, kcalHidden, safeDay } from './safety.js';
import { restSeconds } from './schedule.js';
import { bodyComplete, isMinor, setupGoalDate } from './setup.js';

const median = (xs) => {
  if (!xs.length) return null;
  const s = [...xs].sort((x, y) => x - y);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : Math.round((s[mid - 1] + s[mid]) / 2);
};
const restOf = (e) => (e.rest_sec != null && Number.isFinite(Number(e.rest_sec)) ? Number(e.rest_sec) : restSeconds(e.rest));

/** The plan's training days this week, as their sessions. */
// The days as they will be played: with the safety swaps, like the Plan
// sheet and the session, so the minutes agree everywhere.
function plannedDays(after, content, today) {
  const T = activePlan(after, content);
  const keys = (T.trainer_plan?.schedule || []).filter((d) => d.session && d.session !== 'rest').map((d) => d.session);
  return keys.map((k) => safeDay(after, effectiveDay(k, T, after), today, content.training.safety_swaps?.swaps)).filter((d) => d && (d.exercises || []).length);
}

/** `after`: finishSetup's result. `a`: the setup answers. Returns
 * { perWeek, chosenDays, sessionMin: [lo, hi], restMain, restOther, kcal,
 *   protein, carbs, fat, waterMl, goal: { kg, date } }, each null when the
 * answers don't give it. Rest is in seconds: the first lift of each
 * session (the main one) and the median of the others. */
export function planSummary(after, content, a = {}, today) {
  const out = { perWeek: null, chosenDays: null, sessionMin: null, restMain: null, restOther: null, kcal: null, protein: null, carbs: null, fat: null, waterMl: null, goal: null };
  if (!after) return out;
  const schedule = activePlan(after, content).trainer_plan?.schedule || [];
  const count = schedule.filter((d) => d.session && d.session !== 'rest').length;
  out.perWeek = count || null;
  out.chosenDays = Number.isInteger(a.days) && a.days > 0 ? a.days : null;

  const days = plannedDays(after, content, today);
  if (days.length) {
    const mins = days.map(sessionMinutes);
    out.sessionMin = [Math.min(...mins), Math.max(...mins)];
    const main = days.map((d) => restOf(d.exercises[0])).filter((s) => s > 0);
    const other = days.flatMap((d) => d.exercises.slice(1).map(restOf)).filter((s) => s > 0);
    out.restMain = median(main);
    out.restOther = median(other);
  }

  // Kcal and macros only when the person can see calories and the body
  // answers are all there (no default plan numbers dressed as theirs).
  if (bodyComplete(a, today) && !kcalHidden(after)) {
    const m = macroTargets(after, content.nutrition, today);
    if (m && m.source !== 'plan' && m.kcal > 0) Object.assign(out, { kcal: m.kcal, protein: m.protein, carbs: m.carbs, fat: m.fat });
  }

  const hideWeight = after.safety?.hide_weight === true;
  const logs = after.body_logs || [];
  const weight = logs.length ? logs[logs.length - 1].weight_kg : null;
  if (!hideWeight) out.waterMl = waterFromWeight(weight, a.screening);

  const cut = a.goal === 'lose' || a.goal === 'recomp';
  if (cut && !hideWeight && !isMinor(a, today) && !gateOn(after, 'no_deficit', today)) {
    const date = setupGoalDate(a.weight_kg, a.goal_kg, today);
    if (date) out.goal = { kg: a.goal_kg, date };
  }
  return out;
}

/** Rest for the screen: 45 -> '45 s', 75 -> '75 s', 120 -> '2 min', 150 -> '2.5 min'. */
export function restText(sec, t) {
  if (!(sec > 0)) return null;
  if (sec < 120) return t('story.plan.sec', { n: sec });
  return t('story.plan.min', { n: Math.round((sec / 60) * 2) / 2 });
}
