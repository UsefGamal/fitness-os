// Spoken cues (UX-16): a short line said aloud as each interval step or
// follow-along move starts, like Seconds or Down Dog, so the phone can stay
// on the floor. Settings > Training > Sounds > Spoken cues (on unless
// switched off: settings.training.voice !== false). The words come from
// here; store/speak.js says them with the phone's own offline voice.
// Pure; cues.test.js.
import { moveAt, nextMove, PHASE_LABEL } from './intervals.js';

/** Spoken cues are on unless switched off, and only with Sounds on. */
export function voiceOn(training) {
  return training?.sounds !== false && training?.voice !== false;
}

/** "30 seconds", "1 minute 30", "2 minutes". */
export function sayTime(seconds) {
  const s = Math.max(0, Math.round(Number(seconds) || 0));
  if (s < 60) return `${s} second${s === 1 ? '' : 's'}`;
  const m = Math.floor(s / 60);
  const r = s % 60;
  return r ? `${m} minute${m === 1 ? '' : 's'} ${r}` : `${m} minute${m === 1 ? '' : 's'}`;
}

/** What is said as interval step `index` starts. */
export function intervalCue(steps, index, moves) {
  const step = steps[index];
  if (!step) return '';
  if (step.kind === 'work') return `${moveAt(steps, index, moves) || PHASE_LABEL.work}, ${sayTime(step.seconds)}`;
  const coming = nextMove(steps, index, moves);
  if (step.kind === 'cooldown') return `${PHASE_LABEL.cooldown}, ${sayTime(step.seconds)}`;
  return `${PHASE_LABEL[step.kind] || 'Rest'}, ${sayTime(step.seconds)}${coming ? `. Next: ${coming}` : ''}`;
}

/** What is said as follow-along move `index` starts: name, side, time, and the next move. */
export function followCue(steps, index) {
  const step = steps[index];
  if (!step) return '';
  const side = step.side ? `, ${String(step.side).toLowerCase()}` : '';
  const next = steps[index + 1];
  const tail = next ? `. Next: ${next.name}${next.side ? `, ${String(next.side).toLowerCase()}` : ''}` : '. Last one';
  return `${step.name}${side}, ${sayTime(step.seconds)}${tail}`;
}

export const DONE_CUE = 'Done. Nice work.';
