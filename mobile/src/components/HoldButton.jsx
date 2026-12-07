import { useEffect, useRef, useState } from 'react';

import { HOLD_COMMIT_MS, HOLD_STEPS, holdController, holdProgress } from '../lib/holdCommit.js';
import { t } from '../lib/i18n.js';
import { commitBuzz } from '../store/feedback.js';

// The phone's setting, or the app's own switch (Settings > Look).
const calm = () => globalThis.document?.documentElement?.dataset?.motion === 'reduce'
  || Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

const R = 10;
const RING = 2 * Math.PI * R;

/** Hold to commit (lib/holdCommit.js): press and hold about 2 s while the
 * ring fills, then one Success buzz and `onCommit`. A screen reader
 * double-tap, Enter or Space commits at once. Let go too soon and a quiet
 * hint offers a plain tap instead. With reduced motion the ring fills in
 * steps, with no animation. Back on the screen stays live throughout. */
export default function HoldButton({ onCommit, describedBy }) {
  const [p, setP] = useState(0);
  const [early, setEarly] = useState(false);
  const raf = useRef(0);
  const commitRef = useRef(onCommit);
  useEffect(() => { commitRef.current = onCommit; }, [onCommit]);
  // One controller for the button's life (fires once), made after mount.
  const ctl = useRef(null);
  useEffect(() => {
    const c = holdController({
      onCommit: () => { commitBuzz(); commitRef.current(); },
      onEarly: () => setEarly(true),
      onProgress: (v) => setP(v),
      ms: HOLD_COMMIT_MS,
      now: () => performance.now(),
    });
    ctl.current = c;
    return () => { if (raf.current) cancelAnimationFrame(raf.current); c.stop(); };
  }, []);
  const stopFrames = () => { if (raf.current) cancelAnimationFrame(raf.current); raf.current = 0; };

  const frame = () => {
    const c = ctl.current;
    if (!c.holding) { raf.current = 0; return; }
    setP(holdProgress(c.elapsed(), { steps: calm() ? HOLD_STEPS : 0 }));
    raf.current = requestAnimationFrame(frame);
  };
  // Named handlers, not arrows inside the JSX: the i18n lint reads `=> x}>` there as text.
  const down = (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    ctl.current?.down();
    stopFrames();
    raf.current = requestAnimationFrame(frame);
  };
  const up = () => { stopFrames(); ctl.current?.up(); };
  const cancel = () => { stopFrames(); ctl.current?.cancel(); };
  const click = (e) => { stopFrames(); ctl.current?.click(e.detail); };
  const tapInstead = () => { stopFrames(); ctl.current?.click(0); };
  const noMenu = (e) => { e.preventDefault(); };

  return (
    <div className="story-foot hold-foot">
      <button
        type="button"
        className={`btn story-next hold-btn${p > 0 ? ' holding' : ''}`}
        aria-describedby={describedBy ? `${describedBy} hold-sr` : 'hold-sr'}
        onPointerDown={down}
        onPointerUp={up}
        onPointerLeave={cancel}
        onPointerCancel={cancel}
        onContextMenu={noMenu}
        onClick={click}
      >
        <span className="hold-fill" aria-hidden="true" style={{ transform: `scaleX(${p})` }} />
        <svg className="hold-ring" viewBox="0 0 24 24" aria-hidden="true">
          <circle className="hold-track" cx="12" cy="12" r={R} />
          <circle className="hold-arc" cx="12" cy="12" r={R} strokeDasharray={RING} strokeDashoffset={RING * (1 - p)} />
        </svg>
        <span className="hold-label">{t('story.hold')}</span>
      </button>
      <span id="hold-sr" className="sr-only">{t('story.holdAria')}</span>
      <div className="hold-hint-slot" aria-live="polite">
        {early ? <button type="button" className="btn ghost small hold-hint" onClick={tapInstead}>{t('story.holdHint')}</button> : null}
      </div>
    </div>
  );
}
