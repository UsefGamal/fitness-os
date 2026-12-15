import { useState } from 'react';
import { Link, useNavigate } from 'react-router';

import { formatDate, longWeekday } from '../lib/dates.js';
import { t } from '../lib/i18n.js';
import Icon from './Icon.jsx';
import SplitStart from './SplitStart.jsx';

const READY = { good: 'home.ready', easy: 'home.easy', caution: 'home.steady' };

/** formatDate without the weekday: "12 Nov". */
const shortDate = (d) => formatDate(d).replace(/^\S+\s/, '');

/** Home's main card (Home and Plan simplify, Nov 2026): one purpose, one
 * action. Today's session with its size and time and the Start button; on a
 * rest day, the next session and "Train today instead". The muscles and
 * the warm-up live on Plan; last time folds away under the session. */
export default function WorkoutCard({ next, day, time, todays, changed, ready, readyText, starter, last, minutes, glow, again, onChange, onStart, onStartShort }) {
  const [menu, setMenu] = useState(false);
  const navigate = useNavigate();
  const readyChip = ready && READY[ready] ? (
    <span className={`chip${ready === 'good' ? ' accent' : ' warn'}`}><Icon name={ready === 'good' ? 'check' : 'heart'} className="icon" /> {t(READY[ready])}</span>
  ) : null;
  // Dec 2026: only a caution needs the line under the chip; "ready" says it all.
  const why = ready && ready !== 'good' ? readyText : null;

  if (!next || next.isRestToday) {
    return (
      <section className="card workout-card" data-tour="workout">
        <div className="card-head">
          <h2 className="card-title">{t(next ? 'home.today' : 'home.planNext')}</h2>
          {readyChip}
        </div>
        <div className="session-row">
          <div className="session-icon rest"><Icon name="moon" /></div>
          <div className="grow">
            <div className="session-name">{t(next ? 'home.restDay' : 'week.noSession')}</div>
            <div className="session-sub">{next ? <>{t('home.restNext', { label: next.label })} · <span className="nowrap">{time ? t('home.nextOn', { day: longWeekday(next.onDate), time }) : longWeekday(next.onDate)}</span></> : t('week.noSessionNote')}</div>
          </div>
        </div>
        {why ? <div className="muted small ready-text">{why}</div> : null}
        {/* Trained anyway on a rest day: show it, or let it go on (audit UX-2). */}
        {todays?.finished_at ? (
          <Link className="btn secondary" to={`/history/${todays.id}`}><Icon name="check" /> {t(todays.sets.length === 1 ? 'home.doneSetOne' : 'home.doneSets', { n: todays.sets.length })}</Link>
        ) : todays ? (
          <button type="button" className="btn hero" onClick={onStart}><Icon name="play" /> {t('home.resume')}</button>
        ) : null}
        {/* Rest is the plan today: training is a quiet link, not the biggest button. */}
        {!todays ? <div className="card-links"><button type="button" className="card-link" onClick={onChange}>{t('home.trainToday')}</button></div> : null}
      </section>
    );
  }
  const count = day?.exercises?.length || 0;
  const size = [count ? t(count === 1 ? 'home.exOne' : 'home.exN', { n: count }) : null, minutes ? t('home.aboutMin', { min: minutes }) : null, time].filter(Boolean).join(' · ');
  return (
    <section className={`card workout-card${glow ? ' card-glow' : ''}`} data-tour="workout">
      <div className="card-head">
        <h2 className="card-title">{t('home.planToday')}</h2>
        {readyChip || (changed ? <span className="chip">{t('week.changed')}</span> : null)}
      </div>
      <div className="session-row">
        <div className="session-icon"><Icon name="dumbbell" /></div>
        <div className="grow">
          {/* Done something else today (UX-14 Do this again, or a picked session): name what was done. */}
          <div className="session-name">{todays?.finished_at && todays.session_key && todays.session_key !== next.key ? todays.notes || next.label : next.label}</div>
          {size ? <div className="session-sub">{size}</div> : null}
          {starter && !todays?.finished_at ? <div className="starter-line">{t('starter.session', { n: starter.next, all: starter.total })}</div> : null}
        </div>
      </div>
      {why ? <div className="muted small ready-text">{why}</div> : null}
      {last && !todays ? (
        // Last time, set by set (charts step 2), folded: one tap to see what to beat.
        <details className="last-time">
          <summary className="last-head"><span className="grow"><strong>{t('last.title', { label: next.label, date: shortDate(last.date) })}</strong> <span className="muted">· {t(last.sets === 1 ? (last.minutes ? 'last.metaMinOne' : 'last.metaOne') : (last.minutes ? 'last.metaMin' : 'last.meta'), { sets: last.sets, min: last.minutes })}</span></span><Icon name="chev" className="icon chev" /></summary>
          {last.lifts.map((l) => <div key={l.exercise_id} className="last-lift"><span className="grow">{l.name}</span><span className="num">{l.text}</span></div>)}
        </details>
      ) : null}
      {todays?.finished_at ? (
        <Link className="btn secondary" to={`/history/${todays.id}`}><Icon name="check" /> {t(todays.sets.length === 1 ? 'home.doneSetOne' : 'home.doneSets', { n: todays.sets.length })}</Link>
      ) : todays ? (
        <button type="button" className="btn hero" onClick={onStart}><Icon name="play" /> {t('home.resume')}</button>
      ) : (
        <SplitStart id="start-more" label={t('home.start')} open={menu} setOpen={setMenu} onStart={onStart} items={[
          { key: 'short', icon: 'timer', label: t('home.startShortTime'), onClick: onStartShort },
          ...(again ? [{ key: 'again', icon: 'copy', label: t('home.startAgain'), sub: again.label, onClick: again.go }] : []),
          { key: 'change', icon: 'swap', label: t('home.changeWorkout'), onClick: onChange },
          { key: 'plan', icon: 'calendar', label: t('home.viewPlan'), onClick: () => navigate('/plan') },
        ]} />
      )}
    </section>
  );
}
