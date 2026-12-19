// Guided sessions and "Another sport" on Home's "Or do something else"
// (Dec 2026). Content lives in content/guided_sessions.py: each session has
// a warm-up, a cool-down and 6+ drill sets. A line that jumps carries its
// low-impact version after " | ". Pure; guidedSessions.test.js.
import { followSteps } from './followAlong.js';
import { intervalSafetyData, lowImpact } from './safety.js';

/** Guided session keys, in the order the "See all" sheet lists them. */
export const GUIDED_KEYS = ['yoga', 'boxing', 'core', 'rope', 'sweat', 'wake'];
/** Every session type logged in one go (not gym), old ones first. */
export const SESSION_TYPES = ['home', 'recovery', 'cardio', 'padel', ...GUIDED_KEYS, 'sport'];
/** Types whose minutes count as cardio and sport (weekly minutes, Stamina). */
export const AEROBIC_TYPES = ['cardio', 'padel', 'boxing', 'rope', 'sweat', 'sport'];
/** Types that count as a stretch day (Mobility, light days). */
export const STRETCH_TYPES = ['recovery', 'yoga', 'wake'];

const SPLIT = ' | ';

/** A timed rest between moves: played, but not ticked. */
export const isRest = (line) => /^Rest,/.test(String(line));

/** The line as it plays: the jump itself, or with `low` its low-impact
 * version with the same time ("Skier hops, 30s | Skier steps" ->
 * "Skier steps, 30s"). */
export function playLine(line, low = false) {
  const s = String(line);
  const at = s.indexOf(SPLIT);
  if (at < 0) return s;
  const main = s.slice(0, at);
  if (!low) return main;
  const comma = main.indexOf(', ');
  return comma < 0 ? s.slice(at + SPLIT.length) : `${s.slice(at + SPLIT.length)}, ${main.slice(comma + 2)}`;
}

/** Does this drill change when jumps are off? */
export const hasJumps = (session, drill) => [...(session?.warmup || []), ...(drill?.lines || []), ...(session?.cooldown || [])].some((l) => String(l).includes(SPLIT));

/** One drill set as it plays today: { label, focus, warmup, main,
 * cooldown, lines (all, rests too), ticks (no rests), minutes }, or null
 * for an unknown session or drill. */
export function guidedPlan(guided, key, index = 0, { low = false } = {}) {
  const session = guided?.[key];
  const drill = session?.drills?.[index];
  if (!drill) return null;
  const play = (list) => (list || []).map((l) => playLine(l, low));
  const warmup = play(session.warmup);
  const main = play(drill.lines);
  const cooldown = play(session.cooldown);
  const lines = [...warmup, ...main, ...cooldown];
  const seconds = followSteps(lines).reduce((n, s) => n + s.seconds, 0);
  return {
    label: `${session.label}: ${drill.label}`,
    focus: drill.focus,
    warmup,
    main,
    cooldown,
    lines,
    ticks: lines.filter((l) => !isRest(l)),
    minutes: Math.max(1, Math.round(seconds / 60)),
  };
}

/** The follow-along source key for a drill: "guided:boxing.2". */
export const guidedSrc = (key, index) => `guided:${key}.${index}`;

/** [key, index] from a source argument ("boxing.2"), or null. */
export function parseGuided(arg) {
  const m = /^([a-z]+)\.(\d{1,2})$/.exec(String(arg || ''));
  return m && GUIDED_KEYS.includes(m[1]) ? [m[1], Number(m[2])] : null;
}

/** Minutes of the shortest and longest drill sets: the card's "15-24 min". */
export function minutesRange(guided, key) {
  const n = (guided?.[key]?.drills || []).map((_, i) => guidedPlan(guided, key, i).minutes);
  return n.length ? [Math.min(...n), Math.max(...n)] : null;
}

/** Is `name` a match sport (Win / Draw / Loss shown)? */
export const isMatchSport = (sports, name) => Boolean((sports || []).find((s) => s.name === name)?.match);

/** Play the low-impact versions today? When "No jumping for now" is on,
 * and while sets are gentle or the doctor note is open, as Intervals does. */
export const guidedLow = (data, today) => lowImpact(intervalSafetyData(data, today));
