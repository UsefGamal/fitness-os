// Monthly recap (trendy pack): a month of effort as a few story cards.
// Effort only, like the week wrap-up (WRAP-1): days, sessions, minutes,
// work sets, what got trained most, full meal days. No body weight and no
// calories, so it is safe with calories hidden. Pure, tested.
import { isWorkSet, moduleOn } from './data.js';

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

/** '2026-12-11' -> '2026-12'; '2026-12' + -1 -> '2026-11'. */
export function monthOf(iso, shift = 0) {
  const y = Number(iso.slice(0, 4));
  const m = Number(iso.slice(5, 7)) - 1 + shift;
  const d = new Date(Date.UTC(y, m, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

/** The recap for 'YYYY-MM', or null when nothing was trained that month. */
export function monthRecap(data, month, slots = 0) {
  if (!MONTH.test(month || '')) return null;
  const workouts = (data?.workouts || []).filter((w) => typeof w.log_date === 'string' && w.log_date.startsWith(month) && (w.finished_at || w.duration_min));
  if (!workouts.length) return null;
  const days = new Set(workouts.map((w) => w.log_date)).size;
  const minutes = workouts.reduce((n, w) => n + (Number(w.duration_min) > 0 ? Number(w.duration_min) : 0), 0);
  const byId = new Map((data.exercises || []).map((e) => [e.id, e]));
  const groups = new Map();
  const moves = new Map();
  let workSets = 0;
  for (const w of workouts) {
    for (const s of w.sets || []) {
      if (!isWorkSet(s)) continue;
      workSets += 1;
      const ex = byId.get(s.exercise_id);
      if (!ex) continue;
      if (ex.muscle_group) groups.set(ex.muscle_group, (groups.get(ex.muscle_group) || 0) + 1);
      moves.set(ex.name, (moves.get(ex.name) || 0) + 1);
    }
  }
  const top = (m) => [...m.entries()].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0] || null;
  const g = top(groups);
  const x = top(moves);
  let mealDays = null;
  if (moduleOn(data, 'meals') && slots > 0) {
    const ticked = new Map();
    for (const m of data.meal_logs || []) if (m.completed && m.log_date?.startsWith(month)) ticked.set(m.log_date, (ticked.get(m.log_date) || 0) + 1);
    mealDays = [...ticked.values()].filter((n) => n >= slots).length;
  }
  return {
    month,
    days,
    sessions: workouts.length,
    minutes,
    workSets,
    topGroup: g ? { name: g[0], sets: g[1] } : null,
    topMove: x ? { name: x[0], sets: x[1] } : null,
    mealDays,
  };
}

/** Months worth a recap, newest first: this month so far and last month. */
export function recapMonths(data, today, slots = 0) {
  return [monthOf(today), monthOf(today, -1)].filter((m) => monthRecap(data, m, slots));
}
