// Warm-up drills from the day's actual exercises (WUP-1, Dec 2026). The
// muscles today's exercises train pick the drills (content/warmup_drills.py),
// so a swap, a safety change or an own workout changes the warm-up too. The
// plan's own warm-up items stay while today trains the same body parts
// (Legs, Chest, Back, Shoulders, Arms, Core); the table fills the main
// muscles they leave out. Pure helpers, tested in
// warmupDrills.test.js. Warm-up SETS on the first lift are lib/warmup.js.
import { MUSCLE, targetFor } from './muscles.js';

/** The muscles a day's exercises train: { main, helpers }. Main muscles are
 * ranked by how many sets hit them (first seen wins a tie); helpers that are
 * also a main muscle are left out.
 * @param {Array<{ name: string, sets?: number }>} exercises
 * @param {(name: string) => ({ main: string[], helpers?: string[] } | null)} targetOf */
export function dayMuscles(exercises, targetOf) {
  const main = new Map();
  const helpers = new Set();
  for (const ex of exercises || []) {
    const target = ex?.name ? targetOf(ex.name) : null;
    if (!target) continue;
    const n = Number(ex.sets) > 0 ? Number(ex.sets) : 1;
    for (const m of target.main || []) main.set(m, (main.get(m) || 0) + n);
    for (const m of target.helpers || []) helpers.add(m);
  }
  const ranked = [...main.entries()].sort((a, b) => b[1] - a[1]).map(([m]) => m);
  return { main: ranked, helpers: [...helpers].filter((m) => !main.has(m)) };
}

/** One plan warm-up item as a line: "Wall Slide 1x10", "SA Pullover 2x10-12
 * at 20-50%" (the same words content/gym_program.py writes). */
export function itemLine(item) {
  const ramp = item.warm_up_pct ? ` at ${item.warm_up_pct}%` : '';
  return `${item.name} ${item.sets}x${item.reps}${ramp}`;
}

/** The body parts (MUSCLE groups) a list of muscle keys belongs to. */
function groupsOf(keys) {
  return new Set(keys.map((k) => MUSCLE[k]?.group).filter(Boolean));
}

const nameKey = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');

/** The day's warm-up as lines for the card and the follow-along: the opener
 * (the day's easy walk or bike, or the table's when the day has none), the
 * drills for main muscles nothing else warms, then the plan's own items,
 * closest to the first lift. A plan item stays while its main muscles sit in
 * a body part today trains (a rotator cuff drill stays on a push day, a glute
 * bridge goes from a pull day); one whose muscles are unknown stays too,
 * unless it repeats the opener. Drills fill up to `max` lines with the items,
 * and at least 1 when a main muscle is still cold. `allow` (the safety
 * limits, lib/exerciseSafety.js) drops any drill or item it blocks.
 * @param {{ pre_cardio?: string, warmup_items?: any[], exercises?: any[] }} day
 * @param {any} training content.training
 * @param {{ targetOf?: (name: string) => ({ main: string[], helpers?: string[] } | null), allow?: (name: string) => boolean }} [opts]
 * @returns {{ opener: string, drills: string[], items: string[], lines: string[] }} */
export function warmupFor(day, training, { targetOf = (name) => targetFor(name, training), allow = () => true } = {}) {
  const table = (training?.warmup?.drills || []).filter((r) => allow(r.name));
  const max = training?.warmup?.max || 6;
  const opener = day?.pre_cardio || training?.warmup?.opener || '';
  const today = dayMuscles(day?.exercises, targetOf);
  const parts = groupsOf([...today.main, ...today.helpers]);
  const covered = new Set();
  const names = new Set();
  const items = [];
  for (const item of day?.warmup_items || []) {
    if (!allow(item.name)) continue;
    const target = targetOf(item.name);
    const main = target?.main || [];
    if (target && ![...groupsOf(main)].some((g) => parts.has(g))) continue;
    if (!target && opener && nameKey(opener).includes(nameKey(item.name))) continue;
    items.push(itemLine(item));
    names.add(nameKey(item.name));
    for (const m of main) covered.add(m);
  }
  const picked = new Set();
  const room = Math.max(1, max - items.length);
  for (const m of today.main) {
    if (picked.size >= room) break;
    if (covered.has(m)) continue;
    const row = table.find((r) => r.muscles[0] === m && !names.has(nameKey(r.name)))
      || table.find((r) => r.muscles.includes(m) && !names.has(nameKey(r.name)));
    if (!row) continue;
    picked.add(row.name);
    for (const k of row.muscles) covered.add(k);
  }
  const drills = table.filter((r) => picked.has(r.name)).map((r) => `${r.name}, ${r.amount}`);
  const lines = [...(opener ? [opener] : []), ...drills, ...items];
  return { opener, drills, items, lines };
}
