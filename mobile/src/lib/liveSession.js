// A "Do something else" session (home workout, recovery, cardio, padel)
// timed live: a stopwatch with one pause, the checklist ticked as you go,
// and the same workout card in the notification shade as a gym workout
// (lib/workoutCard.js cardFor). Pure helpers; store/liveSession.js keeps it.

/** Rest after a home workout exercise before the next one, in seconds. */
export const HOME_REST_S = 60;
/** A session older than this when the app opens again is dropped. */
export const STALE_MS = 6 * 60 * 60 * 1000;
const MAX_ITEMS = 40;

/** Headings and lines, checked and cut to size. */
function groupsOf(groups) {
  return (Array.isArray(groups) ? groups : [])
    .filter((g) => Array.isArray(g) && Array.isArray(g[1]))
    .map(([title, xs]) => [String(title || '').slice(0, 40), xs.map((x) => String(x).slice(0, 80)).filter(Boolean).slice(0, MAX_ITEMS)])
    .filter(([, xs]) => xs.length)
    .slice(0, 6);
}
/** The sessions that can be timed (views/Session.jsx SESSIONS). */
export const SESSION_TYPES = ['home', 'recovery', 'cardio', 'padel'];

/**
 * A new session. `id` is the start time: the shade's Pause and Resume carry
 * it back, and it never matches a gym workout's small id.
 * @param {{ type: string, label: string, groups?: [string, string[]][], rest?: string[], plannedMin?: number, now?: number }} p
 */
export function newSession({ type, label, groups = [], rest = [], plannedMin = 0, now = Date.now() }) {
  const parts = groupsOf(groups);
  const list = parts.flatMap(([, xs]) => xs).slice(0, MAX_ITEMS);
  return {
    id: now,
    type: String(type),
    label: String(label || '').slice(0, 60),
    // The checklist under its headings (Warm-up, Exercises, ...), and flat.
    groups: parts,
    items: list,
    rest: rest.filter((x) => list.includes(x)),
    ticked: [],
    plannedMin: Math.max(0, Number(plannedMin) || 0),
    startedAt: now,
    pausedAt: null,
    pausedMs: 0,
  };
}

/** A kept session, checked; null when it is broken or too old. */
export function restoreSession(raw, now = Date.now()) {
  if (!raw || typeof raw !== 'object') return null;
  const s = /** @type {any} */ (raw);
  if (!Number.isFinite(s.startedAt) || !(s.id > 0) || !SESSION_TYPES.includes(s.type) || !Array.isArray(s.items)) return null;
  if (s.startedAt > now + 60_000 || now - s.startedAt > STALE_MS) return null;
  const groups = Array.isArray(s.groups) ? s.groups : [['', s.items]];
  const base = newSession({ type: s.type, label: s.label, groups, rest: Array.isArray(s.rest) ? s.rest.map(String) : [], plannedMin: s.plannedMin, now: s.startedAt });
  return {
    ...base,
    id: s.id,
    ticked: Array.isArray(s.ticked) ? s.ticked.map(String).filter((x) => base.items.includes(x)) : [],
    pausedAt: Number.isFinite(s.pausedAt) ? s.pausedAt : null,
    pausedMs: Math.max(0, Number(s.pausedMs) || 0),
  };
}

/** Milliseconds timed so far, pauses left out. */
export function elapsedMs(s, now = Date.now()) {
  if (!s) return 0;
  return Math.max(0, (s.pausedAt ?? now) - s.startedAt - s.pausedMs);
}

/** Paused (true) or running (false) from `at`; nothing changes when it already is. */
export function setPaused(s, paused, at = Date.now()) {
  if (!s || Boolean(s.pausedAt) === paused) return s;
  if (paused) return { ...s, pausedAt: Math.max(s.startedAt, at) };
  return { ...s, pausedAt: null, pausedMs: s.pausedMs + Math.max(0, at - s.pausedAt) };
}

/** Tick or untick a checklist line. */
export function toggleItem(s, name) {
  if (!s || !s.items.includes(name)) return s;
  const ticked = s.ticked.includes(name) ? s.ticked.filter((x) => x !== name) : [...s.ticked, name];
  return { ...s, ticked };
}

/** The first line not ticked yet, or ''. */
export function nextItem(s) {
  return s ? s.items.find((x) => !s.ticked.includes(x)) || '' : '';
}

/** The rest to start after `name` was ticked, in seconds, or 0: only after
 * an exercise that needs one, and only when another is still to do. */
export function restAfter(s, name) {
  if (!s || s.pausedAt || !s.rest.includes(name) || !s.ticked.includes(name)) return 0;
  return s.rest.some((x) => !s.ticked.includes(x)) ? HOME_REST_S : 0;
}

/** Minutes to save: the time done, at least 1. */
export function minutesOf(s, now = Date.now()) {
  return Math.min(600, Math.max(1, Math.round(elapsedMs(s, now) / 60000)));
}

/**
 * What lib/workoutCard.js cardFor needs for the shade: the session as the
 * "workout", the next line as the "exercise", the lines ticked as the bar.
 * @param {ReturnType<typeof newSession>} s
 * @param {{ allDone: string, steps: (done: number, of: number) => string, planned: (min: number) => string }} words
 */
export function sessionCardInput(s, words, now = Date.now()) {
  if (!s) return null;
  const of = s.items.length;
  const done = s.ticked.length;
  const next = nextItem(s);
  return {
    workoutId: s.id,
    title: s.label,
    // Title: the next line to do; text: how far along; under it: the session.
    exercise: of ? (next || words.allDone) : s.label,
    detailText: of ? words.steps(done, of) : (s.plannedMin > 0 ? words.planned(s.plannedMin) : s.label),
    progressText: s.label,
    allDone: words.allDone,
    done,
    planned: of,
    activeMs: elapsedMs(s, now),
    paused: Boolean(s.pausedAt),
  };
}

/** Where the shade's "Open" goes: the timed session's page while no gym
 * workout is under way, else `route` as it is. */
export function openRoute(route, s, workoutOn) {
  return route === '/workout' && s && !workoutOn && SESSION_TYPES.includes(s.type) ? `/session/${s.type}` : route;
}
