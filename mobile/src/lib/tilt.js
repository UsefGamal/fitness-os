// Holographic tilt (Dec 2026, trendy round 2): how far a rank or badge card
// leans and where its shine sits, from the phone's tilt or a finger. Pure;
// tilt.test.js.

/** Most a card leans, in degrees. */
export const MAX_TILT = 12;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/** From a finger at (fx, fy), each 0-1 across the card: lean + shine position (0-100). */
export function tiltFromPoint(fx, fy) {
  const x = clamp(fx, 0, 1);
  const y = clamp(fy, 0, 1);
  return { rx: Math.round((0.5 - y) * 2 * MAX_TILT * 10) / 10, ry: Math.round((x - 0.5) * 2 * MAX_TILT * 10) / 10, shine: Math.round(x * 100) };
}

/** From deviceorientation beta/gamma (degrees). The phone's usual reading
 * angle (about 45 degrees back) counts as flat; 25 degrees either way is a full lean. */
export function tiltFromPhone(beta, gamma) {
  if (typeof beta !== 'number' || typeof gamma !== 'number') return null;
  return tiltFromPoint(0.5 + clamp(gamma / 50, -0.5, 0.5), 0.5 + clamp((beta - 45) / 50, -0.5, 0.5));
}
