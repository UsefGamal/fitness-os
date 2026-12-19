// Which picture shows a move (Dec 2026): a free-exercise-db photo first,
// then a RepDB drawing, then one of our own drawings (components/MoveArt.jsx),
// and for a timed line ("5 min easy walk or bike") a picture of the activity.
// Tables come from content/exercise_drawings.py. Pure, tested beside it.

import { entryFor, photoSrc, thumbOf } from './catalogue.js';
import { moveName } from './followAlong.js';

const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/** The value under `name` in `table`, matching case and punctuation loosely. */
function lookup(table, name) {
  if (!table) return null;
  if (table[name] != null) return table[name];
  const n = norm(name);
  for (const [k, v] of Object.entries(table)) if (norm(k) === n) return v;
  return null;
}

/** A RepDB file name -> its bundled URL. */
export const drawingSrc = (file) => `exercise-art/${file}.webp`;

/** The picture for a plan line or a move name, or null:
 *   { kind: 'photo', srcs, thumb, entry }   free-exercise-db (start, end)
 *   { kind: 'drawing', srcs, thumb }        RepDB (start, end, or one hold)
 *   { kind: 'art', art }                    our own drawing, by MoveArt key
 * `byId` is the loaded catalogue's map; without it photos are skipped and
 * the drawings still show. */
export function pictureFor(line, training, byId) {
  if (!line) return null;
  const name = moveName(line) || line;
  const photos = training?.exercise_photos || {};
  const drawn = training?.exercise_drawings || {};
  if (byId) {
    const mapped = lookup(photos, name);
    const entry = (mapped && byId.get(mapped)) || entryFor(name, training, byId);
    if (entry?.photos?.length) {
      return { kind: 'photo', srcs: entry.photos.slice(0, 2).map(photoSrc), thumb: photoSrc(thumbOf(entry)), entry };
    }
  }
  const files = lookup(drawn.files, name);
  if (files?.length) {
    const srcs = files.slice(0, 2).map(drawingSrc);
    return { kind: 'drawing', srcs, thumb: srcs[0] };
  }
  const art = lookup(drawn.art, name);
  if (art) return { kind: 'art', art };
  // The activity named first wins: "15 min cycling. Brisk walk or ..." is a bike.
  const low = String(line).toLowerCase();
  if (!/\d\s*min\b/.test(low)) return null; // "Farmer's walk" is a move, not time
  let best = null;
  for (const [pattern, pic] of drawn.timed || []) {
    const at = low.indexOf(pattern);
    if (at >= 0 && (!best || at < best.at)) best = { at, pic };
  }
  if (!best) return null;
  if (best.pic.startsWith('art:')) return { kind: 'art', art: best.pic.slice(4) };
  const src = drawingSrc(best.pic);
  return { kind: 'drawing', srcs: [src], thumb: src };
}
