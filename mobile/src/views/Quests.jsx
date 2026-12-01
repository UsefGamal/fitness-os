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
  { key: 'daily', label: "Today's habits", note: 'Tick these yourself. They reset every day.' },
  { key: 'weekly', label: 'This week', note: null },
  { key: 'once', label: 'Milestones', note: 'Earned once, from what you log.' },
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
      <button type="button" className="btn ghost small" style={{ paddingInlineStart: 0 }} onClick={() => navigate(-1)}><Icon name="back" /> Back</button>
      <h1 className="page-title" style={{ marginTop: 4 }}>Quests</h1>
      <HabitsSection data={data} today={today} training={training} quests={Q} update={update} />
      <ChallengeEntry ch={ch} st={chState} today={today} />
      <section className="card">
        <div className="row between">
          <div>
            <div className="muted small">Level {badge.level}{badge.current ? ` · ${badge.current.name}` : ''}</div>
            <div className="hero-num">{points} <span className="muted" style={{ fontSize: 'calc(var(--fs-sub) * var(--ts))', fontWeight: 600 }}>points</span></div>
          </div>
          <Icon name="star" className="icon" />
        </div>
        {badge.next ? (
          <>
            <div className="progress" style={{ margin: '10px 0 6px' }}><span style={{ transform: `scaleX(${(badge.pct) / 100})` }} /></div>
            <div className="muted small">{badge.next.threshold - points} to {badge.next.name}</div>
          </>
        ) : <div className="muted small">Every badge earned.</div>}
      </section>
      {GROUPS.map((g) => (
        <div key={g.key}>
          <div className="section-label">{g.label}</div>
          <div className="list">
            {list.filter((t) => t.frequency === g.key && !picked.has(t.key)).map((t) => {
              const on = done.has(t.key);
              const inner = (
                <>
                  <span className={`check${on ? ' on' : ''}`}>{on ? <Icon name="check" /> : null}</span>
                  <div className="grow">{t.label}</div>
                  <span className="meta">+{t.points}</span>
                </>
              );
              return g.key === 'daily' ? (
                <button key={t.key} type="button" className="list-row" aria-pressed={on} onClick={() => update((d) => toggleDaily(d, today, t.key, Q))}>{inner}</button>
              ) : <div key={t.key} className="list-row">{inner}</div>;
            })}
          </div>
          <p className="muted small" style={{ margin: '-4px 16px 12px' }}>{g.note ?? t('quests.weeklyNote', { day: t(startsMonday(data) ? 'week.monday' : 'week.sunday') })}</p>
        </div>
      ))}
    </div>
  );
}
