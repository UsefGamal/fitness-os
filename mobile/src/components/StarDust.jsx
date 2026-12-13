import { useEffect, useRef } from 'react';

import { frameDue, makeStars, starAlpha, stepStars } from '../lib/starDust.js';

/** Should ambient motion rest? Reduce motion (phone or Settings) or a low battery. */
function resting() {
  const root = document.documentElement;
  return root.dataset.motion === 'reduce' || root.classList.contains('low-power')
    || Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
}

/** Star dust (Dec 2026): a faint, slowly rising star field behind the full
 * rest timer. 24 frames a second, stops while the app is hidden, and draws
 * one still frame when motion should rest. Decoration only. */
export default function StarDust({ count = 60 }) {
  const ref = useRef(null);
  useEffect(() => {
    const cv = ref.current;
    const cx = cv?.getContext?.('2d');
    if (!cx || getComputedStyle(cv).display === 'none') return undefined; // light theme: no stars, no loop
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let stars = [];
    let w = 0;
    let h = 0;
    const size = () => {
      w = cv.clientWidth; h = cv.clientHeight;
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      cx.setTransform(dpr, 0, 0, dpr, 0, 0);
      stars = makeStars(count, w, h);
    };
    const colour = getComputedStyle(cv).color || '#fff';
    const draw = (t) => {
      cx.clearRect(0, 0, w, h);
      cx.fillStyle = colour;
      for (const s of stars) {
        cx.globalAlpha = starAlpha(s, t);
        cx.beginPath(); cx.arc(s.x, s.y, s.r, 0, Math.PI * 2); cx.fill();
      }
      cx.globalAlpha = 1;
    };
    size();
    let raf = 0;
    let last = 0;
    const tick = (now) => {
      raf = requestAnimationFrame(tick);
      if (document.hidden || !frameDue(now, last)) return;
      const dt = last ? Math.min((now - last) / 1000, 0.1) : 0;
      last = now;
      stepStars(stars, h, dt);
      draw(now / 1000);
    };
    if (resting()) draw(0);
    else raf = requestAnimationFrame(tick);
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => { size(); draw(last / 1000); }) : null;
    ro?.observe(cv);
    return () => { cancelAnimationFrame(raf); ro?.disconnect(); };
  }, [count]);
  return <canvas ref={ref} className="star-dust" aria-hidden="true" />;
}
