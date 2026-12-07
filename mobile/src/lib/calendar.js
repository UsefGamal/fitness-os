// "Add to calendar" on the Plan page: one session as an .ics event
// (RFC 5545). Floating local time, so it lands at 07:00 on the phone
// whatever the time zone. Pure, tested in calendar.test.js.
import { restSeconds } from './schedule.js';

const esc = (s) => String(s ?? '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

/** Fold lines over 75 octets (RFC 5545 3.1); ASCII-safe approximation. */
function fold(line) {
  const out = [];
  let rest = line;
  while (rest.length > 74) { out.push(rest.slice(0, 74)); rest = ` ${rest.slice(74)}`; }
  out.push(rest);
  return out.join('\r\n');
}

const stamp = (date, time) => `${date.replace(/-/g, '')}T${time.replace(':', '')}00`;

function addMinutes(date, time, minutes) {
  const [h, m] = time.split(':').map(Number);
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCMinutes(h * 60 + m + minutes);
  const iso = d.toISOString();
  return { date: iso.slice(0, 10), time: iso.slice(11, 16) };
}

/** { date: 'YYYY-MM-DD', time: 'HH:MM', minutes, title, description, now: Date } -> .ics text. */
export function sessionIcs({ date, time, minutes = 60, title, description = '', now = new Date() }) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) throw new Error('bad date or time');
  const end = addMinutes(date, time, minutes);
  const dtstamp = `${now.toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`;
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Tafra//Plan//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:fitness-os-${date}-${time.replace(':', '')}@fitness-os.local`,
    `DTSTAMP:${dtstamp}`,
    `DTSTART:${stamp(date, time)}`,
    `DTEND:${stamp(end.date, end.time)}`,
    `SUMMARY:${esc(title)}`,
    ...(description ? [`DESCRIPTION:${esc(description)}`] : []),
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${esc(title)}`,
    'TRIGGER:-PT15M',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return `${lines.map(fold).join('\r\n')}\r\n`;
}

// Session length (Arise review, Dec 2026): from the session's own sets,
// reps and rest, so Plan, Home and the plan-ready screen say the same.
const SEC_PER_REP = 4;
const WARMUP_MIN = 8;
// Walking to the next machine and setting it up.
const CHANGE_SEC = 60;
// A rep count we can't read counts as 40 s of work.
const UNKNOWN_WORK_SEC = 40;

/** Seconds of work in one set: '8-12' -> 40 (10 reps at 4 s), '40s' -> 40,
 * '10 per leg' -> 80, '20-30s per side' -> 50. */
export function workSeconds(reps) {
  const text = String(reps ?? '');
  const m = /^\s*(\d+(?:\.\d+)?)(?:\s*-\s*(\d+(?:\.\d+)?))?\s*(s\b|sec)?/.exec(text);
  if (!m) return UNKNOWN_WORK_SEC;
  const lo = Number(m[1]);
  const mid = (lo + Number(m[2] ?? lo)) / 2;
  const sides = /per (leg|side|arm)/i.test(text) ? 2 : 1;
  return (m[3] ? mid : mid * SEC_PER_REP) * sides;
}

const restOf = (e) => (Number.isFinite(Number(e.rest_sec)) && e.rest_sec != null ? Number(e.rest_sec) : restSeconds(e.rest) ?? 0);

/** Minutes for one session: per exercise, sets x (work + rest) less the
 * last rest, plus its warm-up sets, a minute to change over, about 8 min of
 * warm-up and any cardio after; rounded to 5. 60 with no session. */
export function sessionMinutes(day) {
  if (!day) return 60;
  const exercises = day.exercises || [];
  let sec = 0;
  for (const e of exercises) {
    const sets = Number(e.sets) || 0;
    const rest = restOf(e);
    if (sets > 0) sec += sets * (workSeconds(e.reps) + rest) - rest;
    const warm = Number.parseInt(e.warm_up_sets, 10) || 0;
    if (warm > 0) sec += warm * (workSeconds(e.warm_up_reps ?? 8) + (restSeconds(e.warm_up_rest) ?? 60));
  }
  sec += Math.max(0, exercises.length - 1) * CHANGE_SEC;
  const total = sec / 60 + WARMUP_MIN + (Number(day.cardio_after?.minutes) || 0);
  return Math.max(10, Math.round(total / 5) * 5);
}
