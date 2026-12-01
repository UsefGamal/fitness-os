import { Link } from 'react-router';

import { tickHabit } from './Habits.jsx';
import Icon from './Icon.jsx';
import { asksOn, askDone } from '../lib/challenges.js';
import { formatDate } from '../lib/dates.js';
import { t } from '../lib/i18n.js';

/** What one ask is called: the session, or the habit's short name. */
export const askName = (ask) => (ask === 'training' ? t('chal.ask.training') : t(`habit.name.${ask}`));

/** A small progress ring for a challenge line (day n of days). */
export function ChallengeRing({ n, days, size = 44 }) {
  const r = size / 2 - 4;
  const c = 2 * Math.PI * r;
  return (
    <svg className="chal-ring" width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface3)" strokeWidth="4" />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--accent-stroke)" strokeWidth="4" strokeLinecap="round" strokeDasharray={`${(c * n) / days} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
    </svg>
  );
}

/** Quests: the running challenge, or a way to try one. */
export function ChallengeEntry({ ch, st, today }) {
  return (
    <>
      <div className="section-label">{t('chal.section')}</div>
      <div className="list">
        {ch ? (
          <Link to="/challenge" className="list-row">
            <ChallengeRing n={ch.start > today ? 0 : st.dayNumber} days={st.days} />
            <div className="grow">
              <div className="habit-name">{ch.def.name}</div>
              <div className="muted small">{ch.start > today ? t('chal.notYet', { date: formatDate(ch.start) }) : t('chal.dayOf', { n: st.dayNumber, days: st.days })}</div>
            </div>
            <Icon name="chev" className="icon chev" />
          </Link>
        ) : (
          <Link to="/challenges" className="list-row">
            <div className="grow">
              <div className="habit-name">{t('chal.try')}</div>
              <div className="muted small">{t('chal.tryNote')}</div>
            </div>
            <Icon name="chev" className="icon chev" />
          </Link>
        )}
      </div>
    </>
  );
}

/** Home: the running challenge while today is not kept yet. */
export function ChallengeLine({ data, ch, st, today, training, quests, update }) {
  const open = asksOn(ch, today).filter((a) => askDone(data, a, today, training) === false);
  // The tick, as in the mockup: the next ask you tick by hand (the session
  // and water tick themselves, so they open the challenge instead).
  const hand = open.find((a) => a !== 'training' && a !== 'hydration');
  return (
    <div className="backup-line habit-line challenge-line">
      <Link to="/challenge" className="grow challenge-link">
        <ChallengeRing n={st.dayNumber} days={st.days} size={40} />
        <span className="grow habit-line-text">
          <strong>{t('chal.home', { name: ch.def.name, n: st.dayNumber, days: st.days })}</strong>
          <span className="muted small">{t('chal.homeOpen', { asks: open.map(askName).join(', ') })}</span>
        </span>
      </Link>
      {hand ? (
        <button type="button" className="check big-check" aria-pressed={false} aria-label={t('habit.homeTick', { name: askName(hand) })} onClick={() => tickHabit(update, today, hand, quests, false)} />
      ) : <Link to="/challenge" className="icon-btn" aria-label={t('chal.open', { name: ch.def.name })}><Icon name="chev" className="icon chev" /></Link>}
    </div>
  );
}

/** The finish: a full-size ring around the days kept. */
export function DoneRing({ kept, days }) {
  return (
    <span className="chal-done-ring">
      <ChallengeRing n={kept} days={days} size={132} />
      <span className="chal-done-num">{kept}</span>
    </span>
  );
}
