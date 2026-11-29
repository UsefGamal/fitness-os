// The add-water home-screen widget (WaterWidget.java). A tap on +250 / +500
// is kept on the phone by the widget (it can't reach the app's data while the
// app is closed); the app adds those taps to the water log when it next opens
// or comes back to the front.
//
// Each tap has an id (the time it was made, in ms, always rising). The app
// remembers the newest id it has added in settings.widget_water_last, so a
// tap is never added twice, even if the app is closed before the widget hears
// back. The widget drops the taps up to `upTo` once the app's snapshot says so.
import * as D from './data.js';

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const MAX_ML = 1000;

/** The newest widget tap already in the water log. */
export function widgetWaterLast(data) {
  const n = Number(data?.settings?.widget_water_last);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

/** Adds the widget's taps to the water log, each once. Bad entries (no date,
 * a silly amount) are skipped but still counted as seen. */
export function applyWidgetWater(data, taps) {
  const last = widgetWaterLast(data);
  const fresh = (Array.isArray(taps) ? taps : [])
    .map((t) => ({ id: Number(t?.id), date: String(t?.date || ''), ml: Number(t?.ml) }))
    .filter((t) => Number.isFinite(t.id) && t.id > last)
    .sort((a, b) => a.id - b.id);
  if (!fresh.length) return data;
  let next = data;
  for (const t of fresh) {
    if (ISO.test(t.date) && Number.isFinite(t.ml) && t.ml > 0 && t.ml <= MAX_ML) next = D.addWater(next, t.date, Math.round(t.ml));
  }
  return { ...next, settings: { ...next.settings, widget_water_last: fresh[fresh.length - 1].id } };
}

/** What the widget shows until its next tap: today's water and the goal.
 * `hide` follows "Hide numbers on the widget" (SEC-11). */
export function waterWidgetSnapshot(data, today) {
  return {
    date: today,
    ml: D.waterOn(data, today),
    goal: D.waterGoal(data),
    upTo: widgetWaterLast(data),
    hide: data?.settings?.widget_private === true,
  };
}
