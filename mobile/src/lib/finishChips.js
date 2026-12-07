// The finish card's badge row (Arise PR 7). Someone upgrading with months
// of logs can earn a dozen badges at once; the card shows a few and a
// "+N more" link to Stats > Badges instead of a wall of chips. A rank-up
// is the rarest, so it goes first. Pure; finishChips.test.js.

/** How many chips the finish card shows before "+N more". */
export const FINISH_CHIPS = 3;

/** { shown, more }: rank-ups first, then badges in the order earned. */
export function finishChips(list, max = FINISH_CHIPS) {
  const all = Array.isArray(list) ? list : [];
  const sorted = [...all.filter((b) => b?.rank), ...all.filter((b) => !b?.rank)];
  return { shown: sorted.slice(0, max), more: Math.max(0, sorted.length - max) };
}
