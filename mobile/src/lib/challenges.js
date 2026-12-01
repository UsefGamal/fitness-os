// Challenges (discipline plan, 1 Dec 2026): one at a time, a fixed set of
// daily asks for a fixed number of days (content/challenges.py). Asks tick
// from what is already logged: a finished planned session, or a daily
// Quest tick (water ticks itself from the log, lib/habits.js).
//
// The miss rule, "bend, don't break": each 7-day block of a challenge has
// one free miss. A miss never resets anything and the end date never moves;
// a day with nothing to ask (a rest day when training is the only ask)
// counts as kept. The finish shows "19 of 21 days".
// Stored in data.settings.challenge = { id, start, pick } (the running one)
// and data.settings.challenges_done = [{ id, start, end, kept, days }].
// Pure; challenges.test.js.
import { addDays, daysBetween } from './dates.js';
import { HABIT_ANCHOR, habitDone } from './habits.js';
import { ramadanActive } from './ramadan.js';
import { sessionKeyOn } from './schedule.js';

const ISO = /^\d{4}-\d{2}-\d{2}$/;
/** Habits a "pick one" challenge can ask for: no food rules. */
export const PICKS = Object.keys(HABIT_ANCHOR).filter((k) => k !== 'no_processed');
const defs = (content) => (Array.isArray(content?.challenges) ? content.challenges : []);

/** The challenges a person can start today: Ramadan ones only in Ramadan mode. */
export function challengeList(data, content, today) {
  return defs(content).filter((c) => !c.ramadan_only || ramadanActive(data, today));
}

/** The running challenge with its definition and end date, or null. */
export function activeChallenge(data, content) {
  const s = data?.settings?.challenge;
  if (!s || typeof s !== 'object' || typeof s.start !== 'string' || !ISO.test(s.start)) return null;
  const def = defs(content).find((c) => c.id === s.id);
  if (!def) return null;
  const pick = typeof s.pick === 'string' && PICKS.includes(s.pick) ? s.pick : null;
  if (def.pick && !pick) return null;
  return { def, start: s.start, pick, end: addDays(s.start, def.days - 1) };
}

/** Start a challenge (no change while another runs). `pick` is the habit
 * for a "pick one" challenge. */
export function startChallenge(data, content, id, start, pick = null, today = start) {
  if (activeChallenge(data, content)) return data;
  const def = defs(content).find((c) => c.id === id);
  if (!def || !ISO.test(start || '')) return data;
  if (def.pick && !PICKS.includes(pick)) return data;
  if (def.ramadan_only && start !== today) return data;
  return { ...data, settings: { ...data.settings, challenge: { id, start, ...(def.pick ? { pick } : {}) } } };
}

/** The asks for one day of a challenge (the week's list; "pick" replaced). */
export function asksOn(ch, day) {
  const week = Math.floor(daysBetween(ch.start, day) / 7);
  const lists = ch.def.asks || [[]];
  const list = lists[Math.min(Math.max(week, 0), lists.length - 1)] || [];
  return list.map((a) => (a === 'pick' ? ch.pick : a)).filter(Boolean);
}

const trainedOn = (data, day) => (data.workouts || []).some((w) => w.log_date === day && ((w.workout_type || 'gym') !== 'gym' || w.finished_at));

/** One ask on one day: true, false, or null when the day doesn't ask it
 * (training on a rest day, unless the person trained anyway). */
export function askDone(data, ask, day, training) {
  if (ask === 'training') {
    if (trainedOn(data, day)) return true;
    const rest = training ? sessionKeyOn(day, training, data.session_moves || []) === 'rest' : false;
    return rest ? null : false;
  }
  return habitDone(data, ask, day);
}

/** Every day of the challenge up to today: 'kept', 'rest' (nothing asked),
 * 'free' (the block's one free miss), 'missed', 'open' (today, not done
 * yet) or 'future'. Plus counts, today's day number and whether it ended. */
export function challengeState(data, ch, today, training) {
  const statuses = [];
  const freeUsed = new Set();
  for (let i = 0; i < ch.def.days; i += 1) {
    const day = addDays(ch.start, i);
    if (day > today) { statuses.push('future'); continue; }
    const done = asksOn(ch, day).map((a) => askDone(data, a, day, training)).filter((v) => v !== null);
    if (!done.length) statuses.push('rest');
    else if (done.every(Boolean)) statuses.push('kept');
    else if (day === today) statuses.push('open');
    else {
      const block = Math.floor(i / 7);
      if (freeUsed.has(block)) statuses.push('missed');
      else { freeUsed.add(block); statuses.push('free'); }
    }
  }
  const count = (s) => statuses.filter((x) => x === s).length;
  const kept = count('kept') + count('rest');
  const dayNumber = Math.min(ch.def.days, Math.max(1, daysBetween(ch.start, today) + 1));
  const lastKept = today === ch.end && ['kept', 'rest'].includes(statuses[ch.def.days - 1]);
  return { statuses, kept, missed: count('missed'), free: count('free'), dayNumber, days: ch.def.days, ended: today > ch.end || lastKept };
}

/** The note for a day: on the first day, the middle day and the last day. */
export function noteFor(ch, dayNumber) {
  const n = ch.def.notes || {};
  if (dayNumber === 1) return n.first || null;
  if (dayNumber === ch.def.days) return n.last || null;
  if (dayNumber === Math.ceil(ch.def.days / 2)) return n.middle || null;
  return null;
}

/** End the running challenge (finished or stopped early): it goes into
 * challenges_done with its kept days, and nothing else changes. */
export function endChallenge(data, content, today, training) {
  const ch = activeChallenge(data, content);
  if (!ch || today < ch.start) return { ...data, settings: { ...data.settings, challenge: null } };
  const st = challengeState(data, ch, today, training);
  const end = today < ch.end ? today : ch.end;
  const row = { id: ch.def.id, start: ch.start, end, kept: st.kept, days: ch.def.days, ...(st.ended ? {} : { stopped: true }) };
  const done = Array.isArray(data.settings?.challenges_done) ? data.settings.challenges_done : [];
  return { ...data, settings: { ...data.settings, challenge: null, challenges_done: [...done, row] } };
}

/** Hand-ticked habits a finished challenge can leave behind as habits. */
export function keepableHabits(ch) {
  const all = new Set((ch.def.asks || []).flat().map((a) => (a === 'pick' ? ch.pick : a)));
  return [...all].filter((a) => a && Object.hasOwn(HABIT_ANCHOR, a));
}
