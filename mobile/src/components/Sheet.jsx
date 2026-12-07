import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';

import { holdModal } from '../lib/modal.js';
import { pushOverlay } from '../lib/overlays.js';
import Icon from './Icon.jsx';
import { feedback } from '../store/feedback.js';
import { SHEET_CLOSE_MS } from '../lib/sheet.js';
import { t } from '../lib/i18n.js';

const CloseContext = createContext(null);

/** Inside a sheet: close it with the closing animation (P14-16). Outside
 * one, `fallback` is called as is. */
export function useCloseSheet(fallback) {
  const close = useContext(CloseContext);
  return close || fallback;
}

/** A bottom sheet: slides up over the page, closes on the backdrop, the
 * close (X) button, Android back, or a drag down on the handle (P14-16: it
 * slides down and the scrim fades out, in SHEET_CLOSE_MS; with reduced
 * motion both only fade). Focus moves into the sheet and back to what had
 * it when the sheet closes. `focusBody`: a sheet with nothing to tap in a
 * long body lets the keyboard focus the body, so it can still scroll. */
export default function Sheet({ title, onClose, children, focusBody = false }) {
  const [dy, setDy] = useState(0);
  const [closing, setClosing] = useState(false);
  const start = useRef(null);
  const panel = useRef(null);
  const wrap = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const timer = useRef(null);

  const close = useCallback(() => {
    if (timer.current) return;
    setClosing(true);
    timer.current = setTimeout(() => closeRef.current(), SHEET_CLOSE_MS);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);

  // Android back closes the sheet, not the page (E6-S7).
  useEffect(() => pushOverlay(close), [close]);

  // Screen readers can't reach the page behind it (FLOW-1).
  useLayoutEffect(() => holdModal(wrap.current), []);

  // Focus in, and back out to where it was.
  useEffect(() => {
    const before = document.activeElement;
    panel.current?.focus({ preventScroll: true });
    return () => { if (before && typeof before.focus === 'function' && document.contains(before)) before.focus({ preventScroll: true }); };
  }, []);

  // MOVE-1: the sheet follows the finger, stretches a little if pulled up,
  // and a quick flick down closes it even if it moved only a little.
  const flick = useRef({ y: 0, t: 0, v: 0 });
  const down = (e) => { start.current = e.clientY; flick.current = { y: e.clientY, t: e.timeStamp, v: 0 }; e.currentTarget.setPointerCapture?.(e.pointerId); };
  const moveP = (e) => {
    if (start.current == null) return;
    const raw = e.clientY - start.current;
    const f = flick.current;
    const dt = e.timeStamp - f.t;
    if (dt > 0) flick.current = { y: e.clientY, t: e.timeStamp, v: (e.clientY - f.y) / dt };
    setDy(raw >= 0 ? raw : -Math.sqrt(-raw) * 2);
  };
  const up = () => {
    // MOVE-2: a light tap when a drag sends it away.
    if (dy > 80 || (dy > 12 && flick.current.v > 0.6)) { feedback('tap'); close(); }
    start.current = null;
    setDy(0);
  };
  return (
    <CloseContext.Provider value={close}>
      <div ref={wrap} className={`sheet-wrap${closing ? ' closing' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <button type="button" className="sheet-backdrop" tabIndex={-1} aria-hidden="true" onClick={close} />
        <div ref={panel} tabIndex={-1} className="sheet" style={dy ? { transform: `translateY(${dy}px)`, transition: 'none' } : undefined}>
          <div className="sheet-handle" onPointerDown={down} onPointerMove={moveP} onPointerUp={up} onPointerCancel={up}><span /></div>
          <div className="row between" style={{ margin: '0 4px 10px' }}>
            <h2 style={{ margin: 0 }}>{title}</h2>
            <button type="button" className="icon-btn sheet-x" aria-label={t('aria.close')} onClick={close}><Icon name="x" /></button>
          </div>
          <div className="sheet-body" tabIndex={focusBody ? 0 : undefined}>{children}</div>
        </div>
      </div>
    </CloseContext.Provider>
  );
}
