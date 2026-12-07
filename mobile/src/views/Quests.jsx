import { useEffect } from 'react';
import { useNavigate } from 'react-router';

import { ChallengeEntry } from '../components/ChallengeBits.jsx';
import { HabitsSection } from '../components/Habits.jsx';
import Icon from '../components/Icon.jsx';
import { startsMonday } from '../lib/dates.js';
import { activeChallenge, challengeState } from '../lib/challenges.js';
import { pickedHabits, syncHabits } from '../lib/habits.js';
import { t } from '../lib/i18n.js';
import { activePlan } from '../lib/plan.js';
import { badgeProgress, doneKeys, questList, syncQuests, toggleDaily, totalPoints } from '../lib/quests.js';
import { content, useData } from '../store/useData.js';
import { useToday } from '../store/today.js';

const Q = content.quests;
const GROUPS = [
  { key: 'daily', label: 'quests.group.daily', note: 'quests.group.dailyNote' },
  { key: 'weekly', label: 'quests.group.weekly', note: null },
  { key: 'once', label: 'quests.group.once', note: 'quests.group.onceNote' },
];

export default function Quests() {
  const data = useData((s) => s.data);
  const update = useData((s) => s.update);
  const navigate = useNavigate();
  const today = useToday();
  useEffect(() => {
    if (syncHabits(data, today, Q) !== data) update((d) => syncHabits(d, today, Q));
    if (syncQuests(data, today, Q) !== data) update((d) => syncQuests(d, today, Q));
  }, [data, today, update]);
  const done = doneKeys(data, today, Q);
  const list = questList(data, Q, today);
  const points = totalPoints(data);
  const badge = badgeProgress(points, Q);
  const training = activePlan(data, content);
  const ch = activeChallenge(data, content);
  const chState = ch ? challengeState(data, ch, today, training) : null;
  // A picked habit shows under Your habits, so not twice.
  const picked = new Set(pickedHabits(data).map((h) => h.key));

  return (
    <div className="page">
      <button type="button" className="btn ghost small" style={{ paddingInlineStart: 0 }} onClick={() => navigate(-1)}><Icon name="back" /> {t('quests.back')}</button>
      <h1 className="page-title" style={{ marginTop: 4 }}>{t('quests.title')}</h1>
      <HabitsSection data={data} today={today} training={training} quests={Q} update={update} />
      <ChallengeEntry ch={ch} st={chState} today={today} />
      <section className="card">
        <div className="row between">
          <div>
            {/* No "Level N" (round 2): points are what you did, ranks on Stats are what you can do. */}
            {badge.current ? <div className="muted small">{badge.current.name}</div> : null}
            <div className="hero-num">{points} <span className="muted" style={{ fontSize: 'calc(var(--fs-sub) * var(--ts))', fontWeight: 600 }}>{t('quests.points')}</span></div>
          </div>
          <Icon name="star" className="icon" />
        </div>
        {badge.next ? (
          <>
            <div className="progress" style={{ margin: '10px 0 6px' }}><span style={{ transform: `scaleX(${(badge.pct) / 100})` }} /></div>
            <div className="muted small">{t('quests.toNext', { n: badge.next.threshold - points, name: badge.next.name })}</div>
          </>
        ) : <div className="muted small">{t('quests.allBadges')}</div>}
      </section>
      {GROUPS.map((g) => (
        <div key={g.key}>
          <div className="section-label">{t(g.label)}</div>
          <div className="list">
            {list.filter((q) => q.frequency === g.key && !picked.has(q.key)).map((q) => {
              const on = done.has(q.key);
              const inner = (
                <>
                  <span className={`check${on ? ' on' : ''}`}>{on ? <Icon name="check" /> : null}</span>
                  <div className="grow">{q.label}</div>
                  <span className="meta">+{q.points}</span>
                </>
              );
              return g.key === 'daily' ? (
                <button key={q.key} type="button" className="list-row" aria-pressed={on} onClick={() => update((d) => toggleDaily(d, today, q.key, Q))}>{inner}</button>
              ) : <div key={q.key} className="list-row">{inner}</div>;
            })}
          </div>
          <p className="muted small" style={{ margin: '-4px 16px 12px' }}>{g.note ? t(g.note) : t('quests.weeklyNote', { day: t(startsMonday(data) ? 'week.monday' : 'week.sunday') })}</p>
        </div>
      ))}
    </div>
  );
}
