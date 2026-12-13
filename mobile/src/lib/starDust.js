// Star dust (Dec 2026, trendy round 2): a quiet night sky behind the full
// rest timer. Pure maths here; components/StarDust.jsx draws it. starDust.test.js.

/** `n` stars spread over a w x h box. `rand` is Math.random or a stand-in. */
export function makeStars(n, w, h, rand = Math.random) {
  return Array.from({ length: n }, () => ({
    x: rand() * w,
    y: rand() * h,
    r: 0.4 + rand() * 1.1,
    v: 4 + rand() * 10, // px per second, upward
    p: rand() * Math.PI * 2, // twinkle phase
  }));
}

/** Moves every star up by its speed over `dt` seconds; past the top it comes back at the bottom. */
export function stepStars(stars, h, dt) {
  for (const s of stars) {
    s.y -= s.v * dt;
    if (s.y < -2) s.y += h + 4;
  }
  return stars;
}

/** A star's brightness (0.15-0.75) at time `t` seconds: a slow twinkle. */
export const starAlpha = (s, t) => 0.45 + 0.3 * Math.sin(t * 1.1 + s.p);

/** Draw a new frame only every ~41 ms (24 frames a second): enough for slow drift, half the work. */
export const FRAME_MS = 41;
export const frameDue = (now, last) => now - last >= FRAME_MS;
