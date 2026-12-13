// Which reminders to schedule, as plain data (reminders.test.js). The
// native scheduling itself is in store/notify.js.
import { addDays, fromISO, weekdayName } from './dates.js';
import { eveningOption } from './evening.js';
import { defaultTimes, sessionTimeOn, shiftTime } from './times.js';
import { slotLabel } from './meals.js';
import { programDayFor, sessionKeyOn } from './schedule.js';
import { t } from './i18n.js';
import { pausedDays } from './streakPause.js';

export const DAYS_AHEAD = 14;

// Bedtime reminder (3 Dec 2026, a switch, off at first): 9 hours before a
// morning session, so 30 min to wind down and 7.5 h of sleep with an hour
// to get going (10 PM for 7 AM). Only for sessions from 05:00 to 08:30, so
// it always lands between 20:00 and 23:30 the evening before: never at
// midnight or later for a later session, never before dinner for an earlier one.
export const BEDTIME_LEAD = 9 * 60;
export const BED_LEAD = BEDTIME_LEAD - 30;
export const BEDTIME_SESSIONS = ['05:00', '08:30'];
/** Does a session at `hhmm` get a bedtime reminder? */
export const bedtimeFits = (hhmm) => Boolean(hhmm) && hhmm >= BEDTIME_SESSIONS[0] && hhmm <= BEDTIME_SESSIONS[1];

/** Lights-out time for a session at `hhmm` ('07:00' -> '22:30'). */
export const bedFor = (hhmm) => shiftTime(hhmm, -BED_LEAD).time;

function at(iso, hhmm, lead = 0) {
  const { time, dayShift } = shiftTime(hhmm, -lead);
  const [h, m] = time.split(':').map(Number);
  const d = fromISO(addDays(iso, dayShift));
  d.setHours(h, m, 0, 0);
  return d;
}

/** What is already logged, so a done day gets no reminder (P14-12):
 * { workouts: Set of dates with a finished workout, meals: Set of
 * "date|slot" with a completed meal, paused: Set of dates in a paused
 * week, which get no training reminders (T-24) }. */
export function doneFrom(data) {
  return {
    paused: pausedDays(data),
    workouts: new Set((data?.workouts || []).filter((w) => w.finished_at && w.log_date).map((w) => w.log_date)),
    meals: new Set((data?.meal_logs || []).filter((m) => m.completed).map((m) => `${m.log_date}|${m.meal_slot}`)),
  };
}

/** Each reminder: { id, at, title, body, route } where `route` is the
 * screen a tap opens. `evening` is data.evening_plan ({ weekday: option key }); `times` is
 * lib/times.js timesOf() (defaults when left out); `done` is doneFrom(data). */
export function plannedReminders(today, content, now = new Date(), moves = [], evening = {}, times = defaultTimes(content), done = {}) {
  const out = [];
  const { training, nutrition } = content;
  const lead = times.remind_before;
  const when = (time) => (lead ? t('remind.inMin', { time, min: lead }) : t('remind.now', { time }));
  for (let i = 0; i < DAYS_AHEAD; i += 1) {
    const day = addDays(today, i);
    // A paused week (sick or away): meals still remind, training doesn't.
    const paused = Boolean(done.paused?.has(day));
    const sessionTime = sessionTimeOn(times, weekdayName(day));
    if (!paused && times.remind_workouts !== false && sessionTime && sessionKeyOn(day, training, moves) !== 'rest' && !done.workouts?.has(day)) {
      const session = programDayFor(day, training, moves);
      if (session) out.push({
        id: 1000 + i,
        at: at(day, sessionTime, lead),
        title: t('remind.at', { what: session.label, time: sessionTime }),
        body: `${when(sessionTime)} · ${session.focus}`,
        route: '/workout',
      });
    }
    // Tonight's bedtime belongs to tomorrow's session; day 0's is gone by now.
    if (!paused && times.remind_bedtime === true && bedtimeFits(sessionTime) && sessionKeyOn(day, training, moves) !== 'rest' && !done.workouts?.has(day)) {
      const session = programDayFor(day, training, moves);
      if (session) out.push({
        id: 4000 + i,
        at: at(day, sessionTime, BEDTIME_LEAD),
        title: t('remind.bedtime'),
        body: t('remind.bedtimeBody', { bed: bedFor(sessionTime), what: session.label, time: sessionTime }),
        route: '/night',
      });
    }
    const night = !paused && times.remind_evening !== false ? eveningOption(evening?.[weekdayName(day)]) : null;
    if (night) out.push({ id: 3000 + i, at: at(day, times.evening_time, lead), title: t('remind.at', { what: night.label, time: times.evening_time }), body: `${when(times.evening_time)} · ${night.note}`, route: night.route });
    if (times.remind_meals === true) {
      nutrition.meal_slots.forEach((slot, j) => {
        if (done.meals?.has(`${day}|${slot}`)) return;
        const start = times.meal_times?.[slot] || nutrition.meal_slot_windows[slot].split('–')[0];
        out.push({ id: 2000 + i * 10 + j, at: at(day, start), title: slotLabel(slot), body: t('remind.meal'), route: '/meals' });
      });
    }
  }
  return out.filter((r) => r.at > now);
}

/** Planned reminders as Android local notifications on `channel`: the
 * route rides along so a tap opens that screen (lib/routes.js checks it
 * again on the way back in). TEST-1 part C: was inline in store/notify.js. */
// Same status-bar mark and green as the rest timer and every other notification,
// not the full app icon (res/drawable/ic_stat_bolt.xml, the monochrome ط).
export const NOTIFY_ICON = 'ic_stat_bolt';
export const NOTIFY_COLOR = '#30d158';

export function toNotifications(planned, channel) {
  return planned.map((r) => ({ id: r.id, title: r.title, body: r.body, channelId: channel, smallIcon: NOTIFY_ICON, iconColor: NOTIFY_COLOR, extra: { route: r.route }, schedule: { at: r.at, allowWhileIdle: true } }));
}

/** Should reminders be planned again when the app comes back to the
 * front (red-team F1 and Q68)? Yes when the day, the time zone or the
 * exact-alarm switch changed since the last plan, or it is over 6 hours
 * old. `prev` null: never planned. */
export function replanOnResume(prev, now) {
  if (!prev) return true;
  return prev.day !== now.day || prev.tz !== now.tz || prev.exact !== now.exact || now.at - prev.at > 6 * 60 * 60 * 1000;
}
