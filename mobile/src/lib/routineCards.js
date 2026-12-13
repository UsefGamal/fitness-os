// Routine cards (T-27): about how long a session takes, why the Best fit
// fits, and the shelf each routine sits on (Gym, Home, Sport, Cardio).
// Pure, tested in routineCards.test.js.
import { sessionMinutes } from './calendar.js';
import { beginnerOnlyOn } from './safety.js';
import { isExperienced } from './splitFit.js';

export const SHELVES = ['gym', 'home', 'sport', 'cardio'];

/** The shelf a routine sits on; saved and older ones go by their place. */
export function shelfOf(r) {
  if (SHELVES.includes(r?.shelf)) return r.shelf;
  return r?.place === 'home' ? 'home' : 'gym';
}

/** The routines in shelf order, empty shelves left out: [{ shelf, list }]. */
export function byShelf(list) {
  return SHELVES.map((shelf) => ({ shelf, list: list.filter((r) => shelfOf(r) === shelf) })).filter((g) => g.list.length);
}

/** About how long one of its sessions takes, in minutes (the middle one). */
export function routineMinutes(r) {
  const mins = (r?.program || []).filter((s) => s?.exercises?.length).map((s) => sessionMinutes(s)).sort((a, b) => a - b);
  if (!mins.length) return null;
  return mins[Math.floor((mins.length - 1) / 2)];
}

/** Why the Best fit is the best fit: 'safety' (a safety answer keeps a
 * person who has trained on beginner plans for now), 'new' (new to
 * training, full body first), 'days' (fits the days a week) or 'home'
 * (the plan for training at home, whatever the days). `best` is the Best
 * fit routine, `days` the days a week the person said. */
export function bestWhy(data, today, best = null, days = null) {
  const trained = isExperienced(data, today);
  if (trained && beginnerOnlyOn(data, today)) return 'safety';
  if (!trained) return 'new';
  return best && days && best.days !== days && best.place === 'home' ? 'home' : 'days';
}

/** The routine carousel (Dec 2026): the best fit first, then the others
 * that train on `days` days, at most `max`. Empty when only one would show. */
export function carouselPicks(list, best, days, max = 6) {
  const first = list.filter((r) => r.id === best);
  const rest = list.filter((r) => r.id !== best && r.days === days);
  const picks = [...first, ...rest].slice(0, max);
  return picks.length > 1 ? picks : [];
}
