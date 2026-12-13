// One "next thing" light on Home (Dec 2026, trendy round 2 features): the
// card glow sits on one item at a time. The workout while it is due; after
// that the meal whose time has passed, else water when it is behind the
// day's pace. Nothing at night or while a workout runs; in Ramadan only the
// workout (meal and water times follow the fast there, not this pace). Pure; nextLight.test.js.

const toMin = (hm) => {
  const [h, m] = String(hm || '').split(':').map(Number);
  return Number.isFinite(h) ? h * 60 + (m || 0) : null;
};

/** A meal counts as due this long after its time. */
export const MEAL_GRACE = 30;
/** Water's day runs from 07:00 to 21:00; behind means a glass short of that pace. */
const WATER_FROM = 7 * 60;
const WATER_UNTIL = 21 * 60;
const GLASS = 250;

/**
 * Which item glows: 'workout', 'meals', 'water' or null.
 * meals: { on, times: [HH:MM per slot], done: [bool per slot] }
 * water: { on, ml, goal }
 * @param {{ nowMin: number, night?: boolean, ramadan?: boolean, active?: boolean, sessionDue?: boolean,
 *   meals?: { on?: boolean, times?: (string|undefined)[], done?: boolean[] },
 *   water?: { on?: boolean, ml?: number, goal?: number } }} o
 */
export function nextLight({ nowMin, night = false, ramadan = false, active = false, sessionDue = false, meals = {}, water = {} }) {
  const ml = water.ml || 0;
  const goal = water.goal || 0;
  if (night || active) return null;
  if (sessionDue) return 'workout';
  if (ramadan) return null;
  if (meals.on && (meals.times || []).some((tm, i) => !meals.done?.[i] && toMin(tm) != null && nowMin >= toMin(tm) + MEAL_GRACE)) return 'meals';
  if (water.on && goal > 0 && nowMin > WATER_FROM) {
    const part = Math.min(1, (nowMin - WATER_FROM) / (WATER_UNTIL - WATER_FROM));
    if (ml < goal && ml + GLASS <= goal * part) return 'water';
  }
  return null;
}
