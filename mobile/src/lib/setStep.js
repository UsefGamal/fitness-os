// One tap of − or + on the next set (Workout.jsx set list). Pure, so the
// limits are tested: weights land on the exercise's step grid, a barbell
// never steps below the empty bar once loaded, and nothing passes the
// ruler's own limits (SetPicker PICK_MAX_*).

/**
 * The weight after one step.
 * @param {number} kg current weight
 * @param {number} dir -1 or 1
 * @param {{ step: number, max: number, barKg?: number | null }} o
 * @returns {number}
 */
export function stepKg(kg, dir, { step, max, barKg = null }) {
  const onGrid = Math.round(kg / step) * step;
  // Off the grid (typed 52.3): the first tap snaps to the next step that way.
  let next = Math.abs(onGrid - kg) > 1e-9 ? (dir > 0 ? Math.ceil(kg / step) : Math.floor(kg / step)) * step : kg + dir * step;
  const floor = barKg && kg >= barKg ? barKg : 0;
  next = Math.min(max, Math.max(floor, next));
  return +next.toFixed(2);
}

/**
 * Reps or seconds after one step.
 * @param {number} n current value
 * @param {number} dir -1 or 1
 * @param {{ step: number, min: number, max: number }} o
 * @returns {number}
 */
export function stepCount(n, dir, { step, min, max }) {
  return Math.min(max, Math.max(min, n + dir * step));
}
