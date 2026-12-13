// Low power (Dec 2026, trendy round 2): the moving backgrounds and lights
// rest when the battery runs low and the phone is not charging, the point
// where Android's Battery Saver usually turns on. The WebView can't read
// Battery Saver itself, so the battery level stands in for it. Pure;
// lowPower.test.js.

/** True when the ambient motion should rest. Unknown battery: false. */
export function isLowPower(battery, threshold = 0.2) {
  if (!battery || typeof battery.level !== 'number') return false;
  return !battery.charging && battery.level <= threshold;
}

/**
 * Keeps `root.classList` 'low-power' in step with the battery. Returns a stop function.
 * @param {{ classList: { toggle: (c: string, on: boolean) => unknown } }} root
 * @param {any} [nav] navigator, or a stand-in with getBattery()
 */
export function watchLowPower(root, nav = globalThis.navigator) {
  let stopped = false;
  let bat = null;
  const update = () => { if (!stopped) root.classList.toggle('low-power', isLowPower(bat)); };
  if (!nav?.getBattery) return () => {};
  nav.getBattery().then((b) => {
    bat = b;
    update();
    b.addEventListener?.('levelchange', update);
    b.addEventListener?.('chargingchange', update);
  }).catch(() => {});
  return () => {
    stopped = true;
    bat?.removeEventListener?.('levelchange', update);
    bat?.removeEventListener?.('chargingchange', update);
  };
}
