// What Settings says about the workout notification, from the native
// RestTimer.liveStatus() readout (WorkoutNotifier.capabilities). The tier is
// decided natively from what the phone can do, never from its brand; this
// only turns it into one line and, where it helps, a settings button.

/**
 * @typedef {{ tier?: string, sdk?: number, canPromote?: boolean, lastPromoted?: number,
 *   manufacturer?: string, model?: string, release?: string, oneUi?: number }} LiveStatus
 */

/**
 * The state to show, or null when there is nothing to say (the web, or an
 * older app without the readout).
 * - live: Android promoted the last workout notification (chip, top of shade, lock screen).
 * - ready: it can be promoted; no workout has shown it yet.
 * - notPromoted: it asked, but this phone didn't promote it (some phones list only their own picks).
 * - notAllowed: Android 16+ with Live Updates switched off for the app.
 * - standard: an Android before 16: a standard notification with the same content.
 * - compact: the channel was turned down to silent: a short notification, no buttons.
 * - off: notifications are off for the app or the workout channel.
 * `button`: 'live' opens the Live Updates switch, 'notifications' the notification settings.
 * @param {LiveStatus | null | undefined} s
 * @returns {{ state: string, button: 'live' | 'notifications' | null } | null}
 */
export function liveUpdateState(s) {
  if (!s || typeof s.tier !== 'string' || !s.tier) return null;
  const android16 = Number(s.sdk) >= 36;
  switch (s.tier) {
    case 'NONE': return { state: 'off', button: 'notifications' };
    case 'C': return { state: 'compact', button: 'notifications' };
    case 'B': return android16 ? { state: 'notAllowed', button: 'live' } : { state: 'standard', button: null };
    case 'A':
      if (s.lastPromoted === 1) return { state: 'live', button: null };
      if (s.lastPromoted === 0) return { state: 'notPromoted', button: 'live' };
      return { state: 'ready', button: null };
    default: return null;
  }
}

/**
 * "Samsung SM-A556E · Android 16 · One UI 8.0": for a bug report or a test
 * note. One UI comes from Samsung's own version number (80000 = 8.0).
 * @param {LiveStatus | null | undefined} s
 */
export function deviceLine(s) {
  if (!s) return '';
  const brand = String(s.manufacturer || '').trim();
  const parts = [[brand ? brand[0].toUpperCase() + brand.slice(1) : '', String(s.model || '').trim()].filter(Boolean).join(' ')];
  if (s.release) parts.push(`Android ${s.release}`);
  const ui = Number(s.oneUi) || 0;
  if (ui > 0) parts.push(`One UI ${Math.floor(ui / 10000)}.${Math.floor((ui % 10000) / 100)}`);
  return parts.filter(Boolean).join(' · ');
}
