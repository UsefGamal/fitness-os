// The guided tour (ONB-3, 19 Nov 2026; every page since 29 Nov): after
// first-time setup the screen dims and a spotlight walks page by page over
// the main controls, one tip at a time. Tap Next
// (or the lit control, or anywhere on the dim) to go on; Skip ends it. It
// shows once, and Settings > Help can play it again. Pure; tour.test.js.

/** The stops in order, page by page (Yusuf, 29 Nov: "takes you through
 * each page and its functionality"). `page` is the route the tour opens
 * first; `target` is the control's data-tour name (a list: the first one on
 * screen), null is a card in the middle with no spotlight. Text is i18n
 * tour.<id>.title and tour.<id>.body. `tab` stops name the page and light
 * its tab; with no tab on screen they show in the middle. Other stops whose
 * control isn't on screen are passed over. `when` leaves a stop out for a
 * switched-off part of the app (Meals off, weight hidden). */
export const TOUR = [
  { id: 'hello', page: '/', target: null },
  { id: 'appbar', page: '/', target: 'appbar' },
  { id: 'settings', page: '/', target: 'settings' },
  { id: 'tabbar', page: '/', target: 'tabbar' },
  { id: 'workout', page: '/', target: 'workout', short: true },
  { id: 'today', page: '/', target: 'today' },
  { id: 'weight', page: '/', target: 'weight', when: 'weight' },
  { id: 'plan', page: '/plan', target: 'tab-plan', tab: true, short: true },
  { id: 'planWeek', page: '/plan', target: 'plan-week' },
  { id: 'planRoutines', page: '/plan', target: 'plan-routines' },
  { id: 'planMine', page: '/plan', target: 'plan-mine' },
  { id: 'start', page: '/workout', target: 'tab-workout', tab: true, short: true },
  { id: 'startGo', page: '/workout', target: ['start-go', 'start-pick'] },
  { id: 'meals', page: '/meals', target: 'tab-meals', tab: true, when: 'meals', short: true },
  { id: 'mealsMacros', page: '/meals', target: 'meals-macros', when: 'meals' },
  { id: 'mealsCard', page: '/meals', target: 'meals-card', when: 'meals' },
  { id: 'mealsShop', page: '/meals', target: 'meals-shop', when: 'meals' },
  { id: 'library', page: '/library', target: ['tab-library', 'library-search'], tab: true },
  { id: 'libraryChips', page: '/library', target: 'library-chips' },
  { id: 'stats', page: '/stats', target: 'tab-stats', tab: true, short: true },
  { id: 'statsTabs', page: '/stats', target: 'stats-tabs' },
  { id: 'settingsSearch', page: '/settings', target: 'settings-search', short: true },
  { id: 'bye', page: '/', target: null },
];

/** The page each stop's name shows in the count ("Plan · 3 of 20"). */
export const PAGE_NAME = { '/': 'tab.home', '/plan': 'tab.plan', '/workout': 'tab.start', '/meals': 'tab.meals', '/library': 'tab.library', '/stats': 'tab.stats', '/settings': 'settings.title' };

/** The stops for this phone: the six `short` ones after setup, every stop
 * with `full` (Help > Show the tour again). Meals stops only with Meals on,
 * the weight stop only when weight is shown. `on` { meals, weight } booleans. */
export function tourStops(on = {}, { full = false } = {}) {
  return TOUR.filter((s) => (full || s.short) && (!s.when || on[s.when] !== false));
}

/** Which of a stop's targets to light, from `present` (data-tour names on
 * screen now). Returns the name, null for a middle card, or undefined when
 * the stop has nothing to show and should be passed over. */
export function stopTarget(stop, present) {
  if (stop.target == null) return null;
  const on = new Set(present);
  const hit = [].concat(stop.target).find((n) => on.has(n));
  if (hit) return hit;
  return stop.tab ? null : undefined;
}

/** Should the tour play now? Only on a phone that went through setup
 * (Yusuf's own phone never did), never during a workout, and once. */
export function tourDue(data, { workoutActive = false } = {}) {
  if (!data?.setup?.done_on || workoutActive) return false;
  return !data.settings?.tour?.done_on;
}

/** Seen (finished or skipped): it doesn't come back by itself. */
export function finishTour(data, today, { skipped = false } = {}) {
  return { ...data, settings: { ...data.settings, tour: { done_on: today, ...(skipped ? { skipped: true } : {}) } } };
}

/** "Show the tour again" in Help. A phone that never ran setup (an older
 * install) gets a setup stamp too, so the tour can play there. */
export function replayTour(data, today) {
  const setup = data.setup?.done_on ? data.setup : { ...(data.setup || {}), done_on: today };
  return { ...data, setup, settings: { ...data.settings, tour: { full: true } } };
}

const GAP = 12; // between the lit control and the tip
const EDGE = 16;

/** Where the tip card goes: under the control when it fits, else above.
 * `rect` { top, bottom } in px, `view` { height, top, bottom } (the safe
 * area), `tip` the card's height. Returns { top } for the card, or a
 * middle placement when there is no control. */
export function placeTip(rect, view, tip) {
  const top = view.top ?? 0;
  const bottom = view.height - (view.bottom ?? 0);
  if (!rect) return { top: Math.max(top + EDGE, Math.round((view.height - tip) / 2)), side: 'middle' };
  const below = rect.bottom + GAP;
  if (below + tip <= bottom - EDGE) return { top: Math.round(below), side: 'below' };
  const above = rect.top - GAP - tip;
  if (above >= top + EDGE) return { top: Math.round(above), side: 'above' };
  // Neither fits (a tall card): over the control's lower part, on screen.
  return { top: Math.round(Math.max(top + EDGE, bottom - EDGE - tip)), side: 'over' };
}
