// Rank letters E..S on the body scores (Dec 2026, round 2 PR 5). A rank
// says what you can do now, on Strength, Stamina and Mobility practice;
// Recovery is a state, so it never gets one. Rules:
//   - one scale: E 0-19, D 20-39, C 40-59, B 60-74, A 75-89, S 90-100;
//   - a letter is earned when the weekly score is at or above its band for
//     EARN_POINTS weekly points in a row (14 days), S for S_POINTS: one
//     good week earns nothing;
//   - a rank never goes down. The best letter is kept in the optional
//     settings.ranks key ({ strength: { letter, on }, ... }); the score
//     beside it always shows today's real value;
//   - Mobility practice counts stretching done, not how far you bend, so
//     its letter stops at B;
//   - no data, no letter (never an E for nothing);
//   - points never buy a rank and a rank never pays points.
// A missing settings.ranks is the old behaviour (no letters yet). Pure;
// ranks.test.js.
import { addDays } from './dates.js';
import { POINTS, scoreAt } from './bodyScores.js';
import { hasMobilityCheck } from './fitnessTest.js';

export const RANKS = ['E', 'D', 'C', 'B', 'A', 'S'];
/** The lowest score of each band. */
export const BAND_MIN = { E: 0, D: 20, C: 40, B: 60, A: 75, S: 90 };
export const RANK_KEYS = ['strength', 'stamina', 'mobility'];
/** The highest letter each score can reach. Mobility stops at B while it
 * only counts practice; a mobility check lifts it to S (capOf). */
export const CAP = { strength: 'S', stamina: 'S', mobility: 'B' };
const PRACTICE_TOP = BAND_MIN.A - 1;

/** The cap for a key and person: mobility reaches S once a mobility check
 * is saved. */
export function capOf(key, data = null, training = null) {
  if (key === 'mobility' && hasMobilityCheck(data, training?.fitness_test?.mobility)) return 'S';
  return CAP[key];
}
export const EARN_POINTS = 3;
export const S_POINTS = 5;

const order = (letter) => RANKS.indexOf(letter);

/** The band a score sits in, or null with no score. */
export function rankFor(score) {
  if (typeof score !== 'number' || !Number.isFinite(score)) return null;
  let out = null;
  for (const l of RANKS) if (score >= BAND_MIN[l]) out = l;
  return out;
}

/** Weekly points a letter needs in a row. */
export const pointsFor = (letter) => (letter === 'S' ? S_POINTS : EARN_POINTS);

/** The letters a score can reach, lowest first. */
export const bandsFor = (key, data = null, training = null) => RANKS.slice(0, order(capOf(key, data, training) || 'S') + 1);

/** POINTS weekly scores per ranked key, oldest first, ending on `today`:
 * { strength: [{ date, value }], stamina, mobility }.
 * @param {any} data @param {string} today @param {any} [training] @param {number} [n] */
export function rankSeries(data, today, training = null, n = POINTS) {
  const out = Object.fromEntries(RANK_KEYS.map((k) => [k, []]));
  for (let i = n - 1; i >= 0; i -= 1) {
    const date = addDays(today, -7 * i);
    for (const k of RANK_KEYS) {
      const s = scoreAt(k, data, date, training);
      // A week with no mobility check in range counts as practice only: at
      // most B, even after an older check lifted the cap.
      const value = k === 'mobility' && typeof s.value === 'number' && !s.basis?.measured ? Math.min(s.value, PRACTICE_TOP) : s.value;
      out[k].push({ date, value });
    }
  }
  return out;
}

/** The date of the point that first completes a run at or above the
 * letter's band, or null when the series never earns it.
 * @param {{ date: string, value: number | null }[]} series @param {string} letter */
export function earned(series, letter) {
  if (!(letter in BAND_MIN) || !Array.isArray(series)) return null;
  const need = pointsFor(letter);
  let run = 0;
  for (const p of series) {
    run = typeof p?.value === 'number' && p.value >= BAND_MIN[letter] ? run + 1 : 0;
    if (run >= need) return p.date;
  }
  return null;
}

/** The best letter a series earns for a key, within its cap:
 * { letter, on } or null. */
export function bestEarned(series, key, data = null, training = null) {
  const letters = bandsFor(key, data, training);
  for (let i = letters.length - 1; i >= 0; i -= 1) {
    const on = earned(series, letters[i]);
    if (on) return { letter: letters[i], on };
  }
  return null;
}

/** The kept rank for a key from settings.ranks, checked and capped, or null. */
export function storedRank(data, key, training = null) {
  const r = data?.settings?.ranks?.[key];
  if (!r || order(r.letter) < 0) return null;
  const cap = capOf(key, data, training);
  if (!cap) return null;
  const letter = order(r.letter) > order(cap) ? cap : r.letter;
  return { letter, on: typeof r.on === 'string' ? r.on : null };
}

/**
 * Keep any higher letter the last POINTS weeks earned. Never lowers one.
 * Returns { data, ups }: `data` is the same object when nothing rose, and
 * `ups` lists the rises ([{ key, letter, on }]) for the finish card.
 * @param {any} data @param {string} today @param {any} [training]
 * @param {Record<string, any[]>} [series] precomputed rankSeries
 */
export function syncRanks(data, today, training = null, series = null) {
  const s = series || rankSeries(data, today, training);
  const ups = [];
  const next = { ...(data?.settings?.ranks || {}) };
  for (const key of RANK_KEYS) {
    const best = bestEarned(s[key], key, data, training);
    if (!best) continue;
    const have = storedRank(data, key, training);
    if (have && order(have.letter) >= order(best.letter)) continue;
    next[key] = { letter: best.letter, on: best.on };
    ups.push({ key, letter: best.letter, on: best.on });
  }
  if (!ups.length) return { data, ups };
  return { data: { ...data, settings: { ...(data.settings || {}), ranks: next } }, ups };
}

/**
 * What the sheet says about the next letter, for a kept letter (or none)
 * and today's score:
 *   { kind: 'top' }                       the cap is reached
 *   { kind: 'gap', n, letter }            n more points to that letter's band
 *   { kind: 'hold', min, letter, weeks }  in the band: hold it to earn it
 *   null                                  no score today
 * @param {string} key @param {string | null} letter @param {number | null} value
 */
export function nextStep(key, letter, value, data = null, training = null) {
  const letters = bandsFor(key, data, training);
  const at = letter ? letters.indexOf(letter) : -1;
  if (letter && at === letters.length - 1) return { kind: 'top' };
  if (typeof value !== 'number') return null;
  // No letter yet: the band today's score sits in is the one to hold.
  const target = at < 0 ? (rankFor(Math.min(value, BAND_MIN[letters[letters.length - 1]])) || letters[0]) : letters[at + 1];
  const capped = order(target) > order(letters[letters.length - 1]) ? letters[letters.length - 1] : target;
  if (value >= BAND_MIN[capped]) return { kind: 'hold', min: BAND_MIN[capped], letter: capped, weeks: pointsFor(capped) };
  return { kind: 'gap', n: BAND_MIN[capped] - value, letter: capped };
}
