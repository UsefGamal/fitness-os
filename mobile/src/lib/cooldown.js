// Stretch cool-down after a session (STR-1): the muscles a logged session
// worked pick the stretches (content/cooldown_stretches.py). Pure helpers,
// tested in cooldown.test.js.
import { targetFor } from './muscles.js';
import { sessionLoads } from './sessionLoad.js';
import { followSteps } from './followAlong.js';
import { totalSeconds } from './training.js';

/** How often each muscle came up in a logged session, as main and helper
 * counts: { main: Map, helpers: Set }. Gym sets by their exercise, home,
 * interval, cardio and padel sessions through sessionLoads. Empty for
 * recovery.
 * @param {any} w @param {any[]} exercises @param {any} training */
export function muscleCounts(w, exercises, training) {
  const main = new Map();
  const helpers = new Set();
  const add = (target, n = 1) => {
    for (const m of target?.main || []) main.set(m, (main.get(m) || 0) + n);
    for (const m of target?.helpers || []) helpers.add(m);
  };
  if (!w || w.workout_type === 'recovery') return { main, helpers };
  for (const s of w.sets || []) {
    const name = (exercises || []).find((e) => e.id === s.exercise_id)?.name;
    if (name) add(targetFor(name, training));
  }
  for (const load of sessionLoads(w, training)) add(load.target, load.sets);
  return { main, helpers };
}

/** The muscles a logged session worked: { main, helpers }, main first by how
 * often they came up. Empty for recovery.
 * @param {any} w @param {any[]} exercises @param {any} training */
export function workedMuscles(w, exercises, training) {
  const { main, helpers } = muscleCounts(w, exercises, training);
  const ranked = [...main.entries()].sort((a, b) => b[1] - a[1]).map(([m]) => m);
  return { main: ranked, helpers: [...helpers].filter((m) => !main.has(m)) };
}

/** Stretch lines for those muscles ("Wall Calf Stretch, 30s/side"): one
 * stretch per muscle not yet covered, main muscles first, then helpers,
 * at most `max`, played standing first. A stretch made for the muscle (its
 * first muscle) wins over one that only also reaches it. [] when nothing
 * matches.
 * @param {{ main: string[], helpers: string[] }} muscles @param {any} cooldown */
export function cooldownLines(muscles, cooldown) {
  const table = cooldown?.stretches || [];
  const max = cooldown?.max || 6;
  const picked = new Set();
  const covered = new Set();
  for (const m of [...(muscles?.main || []), ...(muscles?.helpers || [])]) {
    if (picked.size >= max) break;
    if (covered.has(m)) continue;
    const row = table.find((r) => r.muscles[0] === m) || table.find((r) => r.muscles.includes(m));
    if (!row) continue;
    picked.add(row.name);
    for (const k of row.muscles) covered.add(k);
  }
  return table.filter((r) => picked.has(r.name)).map((r) => `${r.name}, ${r.hold}${r.note ? `, ${r.note}` : ''}`);
}

/** Whole minutes the lines take on the follow-along timer, at least 1. */
export function cooldownMinutes(lines) {
  return Math.max(1, Math.round(totalSeconds(followSteps(lines)) / 60));
}
