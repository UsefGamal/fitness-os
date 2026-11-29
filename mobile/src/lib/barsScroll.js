// The top bar and the tab bar get out of the way while you read, the way the
// X app does (Yusuf, 29 Nov 2026): scrolling down a tab page slides both
// away, any scroll back up brings them back. Pure rule here;
// components/AppBar.jsx wires it to the page scroll. barsScroll.test.js.

export const BARS = {
  top: 56, // px from the top of the page where the bars always show
  slop: 8, // px of scroll in one direction before the bars move
};

/** Should the bars be hidden after scrolling from `from` to `y`?
 * Near the top they always show; otherwise a scroll down past the slop
 * hides them and a scroll up past it shows them. Small jitters keep the
 * current state. */
export function barsHidden({ hidden, from, y }) {
  if (y <= BARS.top) return false;
  const dy = y - from;
  if (dy > BARS.slop) return true;
  if (dy < -BARS.slop) return false;
  return hidden;
}

/** How far the tab bar indicator and the top bar title sit between two
 * tabs while a swipe is dragged: -1 to 1, + towards the next tab. 0 when
 * there is no tab on that side. */
export function swipeProgress(dx, width, { rtl = false, open = true } = {}) {
  if (!open || !(width > 0)) return 0;
  const p = (rtl ? dx : -dx) / width;
  return Math.max(-1, Math.min(1, Math.round(p * 1000) / 1000));
}
