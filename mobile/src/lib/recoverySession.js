// Recovery session built from the week (red-team 3c, option A): stretch the
// muscles the last 7 days worked hardest, in the length the person picks.
// Content lives in content/recovery_program.py. Pure helpers, tested in
// recoverySession.test.js.
import { addDays } from './dates.js';
import { cooldownLines, cooldownMinutes, muscleCounts } from './cooldown.js';
import { MUSCLE, TAG_GROUPS } from './muscles.js';

/** The muscles the last 7 days (today included) worked, hardest first:
 * { main, helpers }. Only sessions on or before today count.
 * @param {any[]} workouts @param {any[]} exercises @param {any} training @param {string} today */
export function weekMuscles(workouts, exercises, training, today) {
  const from = addDays(today, -6);
  const main = new Map();
  const helpers = new Set();
  for (const w of workouts || []) {
    if (!w?.log_date || w.log_date < from || w.log_date > today) continue;
    const c = muscleCounts(w, exercises, training);
    for (const [m, n] of c.main) main.set(m, (main.get(m) || 0) + n);
    for (const m of c.helpers) helpers.add(m);
  }
  const ranked = [...main.entries()].sort((a, b) => b[1] - a[1]).map(([m]) => m);
  return { main: ranked, helpers: [...helpers].filter((m) => !main.has(m)) };
}

/** The body groups ("Legs", "Back") of the two muscles worked hardest,
 * each once, hardest first. [] when nothing was trained. */
export function topGroups(muscles) {
  const out = [];
  for (const m of muscles?.main || []) {
    const g = MUSCLE[m]?.group;
    if (g && TAG_GROUPS.includes(g) && !out.includes(g)) out.push(g);
    if (out.length === 2) break;
  }
  return out;
}

/** The lengths to offer, in minutes, shortest first. */
export function recoveryLengths(recovery) {
  return Object.keys(recovery?.lengths || {}).map(Number).sort((a, b) => a - b);
}

/** The session for one length: { lines, minutes }. Walk first, then the
 * stretches (the week's muscles first, then all-over ones to fill), then
 * rolling and breathing. An unknown length falls back to the default.
 * @param {any} recovery content.training.recovery @param {any} cooldown content.training.cooldown
 * @param {{ main: string[], helpers: string[] }} muscles @param {number} length */
export function recoveryPlan(recovery, cooldown, muscles, length) {
  const lengths = recovery?.lengths || {};
  const part = lengths[length] || lengths[recovery?.default] || { walk: 0, stretches: 6, roll: 0, breathe: 2 };
  const text = recovery?.lines || {};
  const line = (key) => (part[key] > 0 && text[key] ? [text[key].replace('{n}', String(part[key]))] : []);
  const helpers = [...(muscles?.helpers || []), ...(recovery?.all_over || [])];
  const stretches = cooldownLines({ main: muscles?.main || [], helpers }, { ...cooldown, max: part.stretches });
  const lines = [...line('walk'), ...stretches, ...line('roll'), ...line('breathe')];
  return { lines, minutes: lines.length ? cooldownMinutes(lines) : 0 };
}
