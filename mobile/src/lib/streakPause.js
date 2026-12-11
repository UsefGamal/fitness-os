// Pause week (UX-12): a sick or travel week can be paused so it neither
// breaks nor adds to the weekly streak, and plans no workout reminders
// (T-24). 4 pauses in any 365 days; this week or next can be paused (last
// week too, in the first 3 days of a week), and a pause can be taken back
// while the sheet still offers that week. Stored as data.settings.streak_pauses = [the week's 4th day]: a
// Wednesday sits in the same week whether weeks start on Sunday or Monday,
// so a change of week start keeps each pause in its week. Pure;
// streakPause.test.js.
import { addDays, weekStart } from './dates.js';

export const PAUSES_PER_YEAR = 4;

const raw = (data) => (Array.isArray(data?.settings?.streak_pauses) ? data.settings.streak_pauses.filter((d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)) : []);

/** Week starts that are paused: a Set of ISO week starts. */
export function pausedWeeks(data) {
  return new Set(raw(data).map((d) => weekStart(d, data)));
}

/** Pauses that count toward the yearly limit on `today`: weeks starting in
 * the last 365 days, plus the ones ahead. */
export function pausesUsed(data, today) {
  const from = addDays(today, -364);
  return [...pausedWeeks(data)].filter((w) => addDays(w, 6) >= from).length;
}

export function pausesLeft(data, today) {
  return Math.max(0, PAUSES_PER_YEAR - pausesUsed(data, today));
}

/** Days into the new week (0-2, Monday to Wednesday on a Monday start)
 * when the week just finished can still be paused (T-24): a sick week is
 * often only named once it is over. */
export const LAST_WEEK_DAYS = 3;

/** The weeks the sheet offers, each { week, when, paused, canPause, canUndo }:
 * last week (only in the first 3 days of a week), this week and next. */
export function pauseChoices(data, today) {
  const paused = pausedWeeks(data);
  const left = pausesLeft(data, today);
  const thisWeek = weekStart(today, data);
  const weeks = [['this', thisWeek], ['next', addDays(thisWeek, 7)]];
  if (today < addDays(thisWeek, LAST_WEEK_DAYS)) weeks.unshift(['last', addDays(thisWeek, -7)]);
  return weeks.map(([when, week]) => {
    const p = paused.has(week);
    return { week, when, paused: p, canPause: !p && left > 0, canUndo: p };
  });
}

/** Is the week holding `iso` paused? */
export function weekPaused(data, iso) {
  return pausedWeeks(data).has(weekStart(iso, data));
}

/** Every day of every paused week, as ISO dates: no workout reminders
 * then (T-24). */
export function pausedDays(data) {
  const out = new Set();
  for (const w of pausedWeeks(data)) for (let i = 0; i < 7; i += 1) out.add(addDays(w, i));
  return out;
}

function write(data, list) {
  return { ...data, settings: { ...data.settings, streak_pauses: list } };
}

/** Pause the week holding `iso` (one pauseChoices offers, within the limit). */
export function pauseWeek(data, iso, today) {
  const week = weekStart(iso, data);
  const ok = pauseChoices(data, today).find((c) => c.week === week);
  if (!ok || !ok.canPause) return data;
  return write(data, [...raw(data), addDays(week, 3)]);
}

/** Take back the pause on the week holding `iso` (one pauseChoices offers). */
export function unpauseWeek(data, iso, today) {
  const week = weekStart(iso, data);
  const ok = pauseChoices(data, today).find((c) => c.week === week);
  if (!ok || !ok.canUndo) return data;
  return write(data, raw(data).filter((d) => weekStart(d, data) !== week));
}

/** A pause this week or last: the streak is held, so Home and the widget
 * keep showing it even though the person has been away a week (BACK-1). */
export function pauseHolds(data, today) {
  const paused = pausedWeeks(data);
  const w = weekStart(today, data);
  return paused.has(w) || paused.has(addDays(w, -7));
}

/** With all 4 used: the day the oldest one stops counting (null otherwise). */
export function nextPauseBack(data, today) {
  if (pausesLeft(data, today) > 0) return null;
  const from = addDays(today, -364);
  const counted = [...pausedWeeks(data)].filter((w) => addDays(w, 6) >= from).sort();
  return counted.length ? addDays(counted[0], 6 + 365) : null;
}
