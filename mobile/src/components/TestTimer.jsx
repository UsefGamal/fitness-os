import { useEffect, useState } from 'react';

import Icon from './Icon.jsx';
import { clock, timerAt } from '../lib/fitnessTest.js';
import { t } from '../lib/i18n.js';
import { feedback } from '../store/feedback.js';

/** A countdown (squats in a minute) or a stopwatch (the plank hold).
 * Stopping the stopwatch passes the seconds on as the result. */
export default function TestTimer({ timer, onStop }) {
  const [startedAt, setStartedAt] = useState(null);
  const [now, setNow] = useState(() => Date.now());
  const [stopped, setStopped] = useState(null);
  const running = startedAt != null && stopped == null;
  const at = startedAt != null ? timerAt(timer, startedAt, stopped ?? now) : null;

  useEffect(() => {
    if (!running) return undefined;
    const id = setInterval(() => {
      const n = Date.now();
      setNow(n);
      // A countdown ends by itself, with the same sound as the rest timer.
      if (timerAt(timer, startedAt, n).done) {
        setStopped(n);
        feedback('stop', { force: true });
      }
    }, 250);
    return () => clearInterval(id);
  }, [running, startedAt, timer]);

  const start = () => { const n = Date.now(); setStartedAt(n); setNow(n); setStopped(null); feedback('work', { force: true }); };
  const stop = () => {
    const n = Date.now();
    setStopped(n);
    if (onStop) onStop(timerAt(timer, startedAt, n).elapsed);
  };
  const shown = at ? (timer.kind === 'countdown' ? at.left : at.elapsed) : timer.kind === 'countdown' ? timer.seconds : 0;

  const wide = { width: 'auto', padding: '0 20px' };
  let button;
  if (running) button = <button type="button" className="btn secondary" style={wide} onClick={stop}><Icon name="pause" /> {t('ftest.timerStop')}</button>;
  else if (startedAt == null) button = <button type="button" className="btn" style={wide} onClick={start}><Icon name="timer" /> {t('ftest.timerStart')}</button>;
  else button = <button type="button" className="btn secondary" style={wide} onClick={() => { setStartedAt(null); setStopped(null); }}><Icon name="undo" /> {t('ftest.timerReset')}</button>;

  return (
    <div className="row between" style={{ alignItems: 'center' }}>
      <span className="macro-value" style={{ fontSize: 'calc(var(--fs-display) * var(--ts))', fontVariantNumeric: 'tabular-nums' }}>{at?.done ? t('ftest.timerDone') : clock(shown)}</span>
      {/* Only the end is spoken, not every second. */}
      <span className="sr-only" aria-live="polite">{at?.done ? t('ftest.timerDone') : ''}</span>
      {button}
    </div>
  );
}
