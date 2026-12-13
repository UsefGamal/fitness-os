// The night look (Dec 2026, trendy round 2 features): after the evening's
// wind-down time Home turns to a quiet star sky and leads with tomorrow,
// and the bedtime reminder opens a wind-down screen. Also the aurora's mood,
// which follows the day. Pure; night.test.js.
import { addDays, weekdayName } from './dates.js';
import { bedFor, BEDTIME_LEAD, bedtimeFits } from './reminders.js';
import { sessionTimeOn, shiftTime } from './times.js';
import { weekPaused } from './streakPause.js';

/** Night starts at 21:00 at the latest, earlier when tomorrow's bedtime reminder is earlier. */
export const NIGHT_FROM = '21:00';
/** ...and lasts until 04:00. */
export const NIGHT_UNTIL = '04:00';

const hm = (min) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;

/** When tonight's wind-down starts for a session at `sessionTime` tomorrow. */
export function windDownAt(sessionTime) {
  if (!bedtimeFits(sessionTime)) return NIGHT_FROM;
  const at = shiftTime(sessionTime, -BEDTIME_LEAD).time;
  return at < NIGHT_FROM ? at : NIGHT_FROM;
}

/**
 * Is it night now, and what is tomorrow? `nowMin` is minutes since midnight.
 * `tomorrow` is { label, time } of tomorrow's session or null (rest day).
 * `todayPending` is true while today's own session is still to do: the
 * evening then stays on today until it is done or midnight passes.
 * Returns { night, tomorrow, bed } where bed is the lights-out time when
 * tomorrow has an early session and that time hasn't passed yet, else null.
 */
export function nightState(nowMin, tomorrow, todayPending = false) {
  const now = hm(Math.max(0, Math.min(24 * 60 - 1, nowMin)));
  const from = windDownAt(tomorrow?.time);
  const night = now < NIGHT_UNTIL || (!todayPending && now >= from);
  let bed = tomorrow?.time && bedtimeFits(tomorrow.time) ? bedFor(tomorrow.time) : null;
  if (bed && bedPassed(now, bed)) bed = null;
  return { night, tomorrow: tomorrow || null, bed };
}

/** Has the evening bed time `bed` already gone by at `now` (both HH:MM)? */
function bedPassed(now, bed) {
  const late = (x) => (x < '12:00' ? `${Number(x.slice(0, 2)) + 24}${x.slice(2)}` : x);
  return late(now) > late(bed);
}

/** The day a night screen speaks of: after midnight it is still "tonight", so tomorrow is today. */
export const tomorrowOf = (today, nowMin) => (nowMin < 4 * 60 ? today : addDays(today, 1));

/**
 * The aurora's mood on Home:
 * 'night' after wind-down (stars instead), 'done' once today's workout is
 * finished (brighter), 'rest' on a rest day (calm blues), else 'train'.
 */
export function auroraMood({ night = false, doneToday = false, trainingDay = false } = {}) {
  if (night) return 'night';
  if (doneToday) return 'done';
  return trainingDay ? 'train' : 'rest';
}

/** The session on `day` as { label, time }, or null on a rest day. */
export function sessionOn(data, content, day, deps) {
  const { activePlan, sessionKeyOn, programDayFor, effectiveTimes } = deps;
  if (weekPaused(data, day)) return null;
  const T = activePlan(data, content);
  const moves = data.session_moves || [];
  if (sessionKeyOn(day, T, moves) === 'rest') return null;
  const s = programDayFor(day, T, moves);
  if (!s || s.isRestToday) return null;
  return { label: s.label, time: sessionTimeOn(effectiveTimes(data, content, day), weekdayName(day)) || null };
}
