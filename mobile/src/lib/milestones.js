// Weight milestones (UX compare item 18): stops every 2-5 kg between the
// start and the goal, about five of them, each celebrated when the trend
// (not one weigh-in) passes it. Pure; milestones.test.js.
import { daysBetween } from './dates.js';

/** A step that makes about five stops, 2 to 5 kg apart. */
export function milestoneStep(distanceKg) {
  return Math.max(2, Math.min(5, Math.round(distanceKg / 5)));
}

/** How long a passed milestone stays "new" on Home. */
export const FRESH_DAYS = 7;

/** From goalProgress(): { step, marks: [{ kg, date|null }], next, done, fresh }
 * or null (maintaining, no goal, or the goal under 4 kg away). Marks are
 * whole kilos and stop a kilo short of the goal, which has its own moment. */
export function milestones(p, today) {
  if (!p || p.mode === 'maintain' || p.target == null || p.start == null) return null;
  const distance = Math.abs(p.start - p.target);
  if (distance < 4) return null;
  const down = p.target < p.start;
  const step = milestoneStep(distance);
  const kgs = [];
  for (let kg = down ? Math.floor(p.start - step) : Math.ceil(p.start + step); down ? kg > p.target + 1 : kg < p.target - 1; kg += down ? -step : step) kgs.push(kg);
  if (!kgs.length) return null;
  const passed = (v, kg) => (down ? v <= kg : v >= kg);
  const marks = kgs.map((kg) => ({ kg, date: (p.series || []).find((s) => passed(s.trend, kg))?.date ?? null }));
  const done = marks.filter((m) => m.date).length;
  const last = done ? marks[done - 1] : null;
  return {
    step,
    marks,
    next: marks.find((m) => !m.date) || null,
    done,
    fresh: last && daysBetween(last.date, today) < FRESH_DAYS ? last : null,
  };
}
