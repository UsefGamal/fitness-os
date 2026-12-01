// Habits (discipline plan, 1 Dec 2026): training is always the first habit,
// then up to three daily quests the person picks, each tied to something
// they already do ("After my workout: 10 min mobility"). Progress is a
// count per week with one free day ("4 of 6 this week"), never a day chain
// that resets: a missed day isn't what breaks a habit, two in a row is
// (Lally 2009; Silverman & Barasch 2023). Ticks are the Quest ticks
// (bonus_logs), so a habit keeps its points. The picks live in
// data.settings.habits = [{ key, anchor, added_on }]. Pure; habits.test.js.
import { addDays, daysBetween, weekStart } from './dates.js';
import { waterGoal, waterOn } from './data.js';
import { weekStreaks } from './insights.js';
import { RETIRED_QUESTS, toggleDaily } from './quests.js';
import { sessionKeyOn } from './schedule.js';

export const MAX_HABITS = 3;

/** Daily quests that can be a habit, with the anchor each one starts on. */
export const HABIT_ANCHOR = {
  mobility: 'after_workout',
  extra_walk: 'after_dinner',
  meal_prep: 'evening',
  hydration: 'all_day',
  sleep: 'morning',
  no_processed: 'all_day',
  make_bed: 'morning',
  day_review: 'evening',
  small_discomfort: 'all_day',
};
export const ANCHORS = ['after_workout', 'after_breakfast', 'after_dinner', 'evening', 'morning', 'all_day'];

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const rawHabits = (data) => (Array.isArray(data?.settings?.habits) ? data.settings.habits : []);
const valid = (h) => h && typeof h.key === 'string' && Object.hasOwn(HABIT_ANCHOR, h.key) && !RETIRED_QUESTS.includes(h.key);

/** The habits this person picked, oldest first, at most MAX_HABITS. */
export function pickedHabits(data) {
  const list = rawHabits(data);
  const seen = new Set();
  const out = [];
  for (const h of list) {
    if (!valid(h) || seen.has(h.key)) continue;
    seen.add(h.key);
    out.push({ key: h.key, anchor: ANCHORS.includes(h.anchor) ? h.anchor : HABIT_ANCHOR[h.key], added_on: typeof h.added_on === 'string' && ISO.test(h.added_on) ? h.added_on : null });
    if (out.length === MAX_HABITS) break;
  }
  return out;
}

/** Daily quests not picked yet: what "Add a habit" offers. */
export function habitChoices(data) {
  const picked = new Set(pickedHabits(data).map((h) => h.key));
  return Object.keys(HABIT_ANCHOR).filter((k) => !picked.has(k));
}

function setHabits(data, habits) {
  return { ...data, settings: { ...data.settings, habits } };
}

/** Pick a habit (no change when it is already picked or three are).
 * Entries this build doesn't know (a newer build's keys, extra fields)
 * are kept as they are. */
export function addHabit(data, key, anchor, today) {
  const now = pickedHabits(data);
  if (!Object.hasOwn(HABIT_ANCHOR, key) || now.length >= MAX_HABITS || now.some((h) => h.key === key)) return data;
  return setHabits(data, [...rawHabits(data), { key, anchor: ANCHORS.includes(anchor) ? anchor : HABIT_ANCHOR[key], added_on: today }]);
}

/** Stop a habit. Its ticks and points stay, as Quest ticks. */
export function removeHabit(data, key) {
  if (!pickedHabits(data).some((h) => h.key === key)) return data;
  return setHabits(data, rawHabits(data).filter((h) => !(h && h.key === key)));
}

/** Water ticks itself once the day's log reaches the goal. */
export function fromLog(data, key, day) {
  return key === 'hydration' && waterOn(data, day) >= waterGoal(data);
}

/** Water picked as a habit ticks itself: once today's log reaches the goal,
 * the Quest tick (and its points, and the day for "a habit 6 days this
 * week") is written for it. Returns the same object when nothing changed. */
export function syncHabits(data, today, quests) {
  if (!pickedHabits(data).some((h) => h.key === 'hydration') || !fromLog(data, 'hydration', today)) return data;
  if ((data.bonus_logs || []).some((b) => b.task_key === 'hydration' && b.log_date === today)) return data;
  return toggleDaily(data, today, 'hydration', quests);
}

/** Was the habit done on a day: its Quest tick, or the log for water. */
export function habitDone(data, key, day) {
  return fromLog(data, key, day) || (data.bonus_logs || []).some((b) => b.task_key === key && b.log_date === day);
}

/** This week for one habit: days (7 entries: true, false, or null for days
 * still to come or before it was picked), done, and need = the days it
 * could be done this week less one free day (at least 1). */
export function habitWeek(data, habit, today) {
  const start = weekStart(today, data);
  const from = habit.added_on && habit.added_on > start ? habit.added_on : start;
  const days = [];
  let done = 0;
  for (let i = 0; i < 7; i += 1) {
    const d = addDays(start, i);
    if (d > today || d < from) { days.push(null); continue; }
    const on = habitDone(data, habit.key, d);
    if (on) done += 1;
    days.push(on);
  }
  const open = daysBetween(from, addDays(start, 6)) + 1;
  return { days, done, need: Math.max(1, open - 1) };
}

/** A calm line after a miss, never a broken streak: 'yesterday' after one
 * missed day, 'again' after two or more. null when today is done, or the
 * habit is too new to have missed anything. */
export function missNote(data, habit, today) {
  if (habitDone(data, habit.key, today)) return null;
  const y = addDays(today, -1);
  if (!habit.added_on || habit.added_on > y || habitDone(data, habit.key, y)) return null;
  const y2 = addDays(today, -2);
  return habit.added_on <= y2 && !habitDone(data, habit.key, y2) ? 'again' : 'yesterday';
}

/** Training as a habit: ticks itself when a session is finished, counts
 * against the plan with the weekly streak's free skip (insights.js), and
 * says how many weeks in a row it has been kept ("week 7 of showing up").
 * Today's tick waits for a gym session to be finished; the week count is
 * the streak's, which counts a session from its start. */
export function trainingHabit(data, today, training) {
  const doneToday = (data.workouts || []).some((w) => w.log_date === today && ((w.workout_type || 'gym') !== 'gym' || w.finished_at));
  const restToday = !doneToday && training ? sessionKeyOn(today, training, data.session_moves || []) === 'rest' : false;
  const s = weekStreaks(data, today);
  return { doneToday, restToday, done: s.week.done, planned: s.week.planned, need: s.week.need, weeks: s.current };
}

/** The habit Home shows under the workout card: the first picked one not
 * done today. null when none is picked or all are done. */
export function homeHabit(data, today) {
  const habit = pickedHabits(data).find((h) => !habitDone(data, h.key, today));
  return habit ? { ...habit, week: habitWeek(data, habit, today) } : null;
}
