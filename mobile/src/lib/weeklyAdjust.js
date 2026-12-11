// Weekly adjust (T-25, G-08): the wrap-up names the week's one change, so
// the decisions that live in five places show up once a week in one. It
// picks, in order: a calorie check that is due (never with calories
// hidden, under 18, or a limit that stops it: targetCheckDue holds those
// rules), the 8-week plan check-in, a recovery week after hard weeks, or
// "keep going". Reads only what is stored already; stores nothing. Pure,
// tested in weeklyAdjust.test.js.
import { checkInDue } from './checkIn.js';
import { hardWeeksInARow, recoveryDue } from './recovery.js';
import { targetCheckDue } from './targetCheck.js';

/** { kind: 'target', dir, step } | { kind: 'checkin' } |
 * { kind: 'recovery', weeks } | { kind: 'keep' }.
 * `targets` is macroTargets() for today, `slots` the meal slots and
 * `minKcal` the person's floor, as Home passes to targetCheckDue. */
export function weeklyAdjust(data, { targets, slots, minKcal, today }) {
  const check = targetCheckDue(data, { targets, slots, minKcal, today });
  if (check) return { kind: 'target', dir: check.dir, step: check.step };
  if (checkInDue(data, today)) return { kind: 'checkin' };
  if (recoveryDue(data, today)) return { kind: 'recovery', weeks: hardWeeksInARow(data, today) };
  return { kind: 'keep' };
}
