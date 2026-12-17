import { useRef, useState } from 'react';
import { Link } from 'react-router';

import Icon from './Icon.jsx';
import SessionArt from './SessionArt.jsx';
import { bringToFront, deckOrder, swipeDeck } from '../lib/sessionDeck.js';
import { t } from '../lib/i18n.js';

// Home (Dec 2026): the other sessions as a fanned deck of mesh-colour cards,
// each with its own drawn scene (SessionArt.jsx),
// right under today's workout. Tap the top card to start it, swipe it
// sideways for the next, or tap a card peeking behind to bring it up.
const SWIPE = 60; // px of drag that counts as a swipe, not a tap

export default function SessionDeck({ sessions, restDay, logged, onStart }) {
  const keys = Object.keys(sessions);
  const doneKeys = logged.map((w) => w.workout_type);
  const [order, setOrder] = useState(() => deckOrder(keys, { restDay, logged: doneKeys }));
  const [dx, setDx] = useState(0);
  const drag = useRef(null);
  const swallow = useRef(false); // a swipe ends in a click: don't start the session

  const down = (e) => { drag.current = { x: e.clientX, y: e.clientY, moved: false }; };
  const move = (e) => {
    const d = drag.current;
    if (!d) return;
    const x = e.clientX - d.x;
    if (!d.moved && Math.abs(x) > 8 && Math.abs(x) > Math.abs(e.clientY - d.y)) d.moved = true;
    if (d.moved) setDx(x);
  };
  const up = () => {
    const d = drag.current;
    drag.current = null;
    if (d?.moved && Math.abs(dx) > SWIPE) setOrder((o) => swipeDeck(o, dx < 0 ? 1 : -1));
    setDx(0);
    swallow.current = Boolean(d?.moved);
  };
  const tapTop = (key) => {
    if (swallow.current) { swallow.current = false; return; }
    onStart(key);
  };

  const shown = order.slice(0, 3);
  return (
    <section className="session-deck" aria-labelledby="deck-title">
      <div className="deck-head">
        <h2 className="section-title" id="deck-title">{t('home.deckTitle')}</h2>
      </div>
      <div className="deck">
        {shown.map((key, i) => {
          const s = sessions[key];
          const done = logged.find((w) => w.workout_type === key);
          const note = done ? `${t('home.loggedToday')}${done.duration_min ? ` · ${done.duration_min} ${t('home.deckMin')}` : ''}` : s.note;
          const body = (
            <>
              <SessionArt type={key} />
              <span className="deck-min" aria-hidden="true">{done ? <Icon name="check" /> : `${s.minutes} ${t('home.deckMin')}`}</span>
              <span className="deck-name">{s.label}</span>
              <span className="deck-note">{note}</span>
              {done ? null : <span className="sr-only">{`${s.minutes} ${t('home.deckMin')}`}</span>}
            </>
          );
          const style = i === 0 && dx ? { translate: `${dx}px 0`, rotate: `${dx / 18}deg`, transition: 'none' } : undefined;
          const cls = `deck-card deck-${key} deck-pos-${i}`;
          if (i > 0) {
            return (
              <button key={key} type="button" className={cls} aria-label={`${t('home.deckShow', { label: s.label })}, ${s.minutes} ${t('home.deckMin')}`} onClick={() => setOrder((o) => bringToFront(o, key))}>{body}</button>
            );
          }
          if (done) return <Link key={key} to={`/history/${done.id}`} className={cls} style={style}>{body}</Link>;
          return (
            <button key={key} type="button" className={cls} style={style}
              onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onClick={() => tapTop(key)}>
              {body}
            </button>
          );
        })}
      </div>
    </section>
  );
}
