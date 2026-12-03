// Injury body map (injury map B, picked 3 Dec 2026): a small front and back
// figure above the six injury chips. Tapping an outline flips the area it
// belongs to; the chips stay the way TalkBack and small joints are picked.
// Pure; injuryMap.test.js.

import { INJURY_AREAS } from './safety.js';

/** Body-map outline (components/muscleShapes.js) -> injury area. Outlines
 *  not listed here (chest, abs, upper back...) pick nothing. There is no
 *  foot outline, so the lower leg stands in for the ankle. */
export const AREA_OF_OUTLINE = {
  'front-deltoids': 'shoulder',
  'back-deltoids': 'shoulder',
  forearm: 'elbow_wrist',
  'lower-back': 'lower_back',
  gluteal: 'hip',
  'hip-abductor': 'hip',
  knees: 'knee',
  calves: 'ankle',
  'left-soleus': 'ankle',
  'right-soleus': 'ankle',
};

/** The injury area an outline picks, or null. */
export const areaOfOutline = (outline) => AREA_OF_OUTLINE[outline] ?? null;

/** `list` with `area` switched on or off, in INJURY_AREAS order. Unknown
 *  areas leave the list as it was (minus unknown entries). */
export function flipArea(list, area) {
  const have = new Set(list || []);
  if (INJURY_AREAS.includes(area)) {
    if (have.has(area)) have.delete(area); else have.add(area);
  }
  return INJURY_AREAS.filter((x) => have.has(x));
}
