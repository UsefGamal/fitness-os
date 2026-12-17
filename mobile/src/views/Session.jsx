import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';

import Icon from '../components/Icon.jsx';
import Sheet, { useCloseSheet } from '../components/Sheet.jsx';
import * as D from '../lib/data.js';
import { syncHealth } from '../store/phoneSync.js';
import { content, useData } from '../store/useData.js';
import { useToday } from '../store/today.js';
import { recoveryLengths, recoveryPlan, topGroups, weekMuscles } from '../lib/recoverySession.js';
import { t } from '../lib/i18n.js';
import { minutesOf, nextItem, restAfter } from '../lib/liveSession.js';
import { useLiveSession } from '../store/liveSession.js';
import { useTimer } from '../store/useTimer.js';
import { useSessionClock } from '../components/SessionRunner.jsx';

const T = content.training;

export const SESSIONS = {
  home: { label: 'Home workout', note: 'Bodyweight, no gym needed', minutes: 40 },
  recovery: { label: 'Recovery', note: 'Walk, stretch, breathe', minutes: T.recovery.default },
  cardio: { label: 'Cardio', note: T.cardio_session.label, minutes: 25 },
  padel: { label: 'Padel', note: 'Match or practice', minutes: 90 },
};

const RESULTS = [['win', 'Win'], ['draw', 'Draw'], ['loss', 'Loss']];

function Checklist({ title, items, ticked, onTick }) {
  if (!items?.length) return null;
  return (
    <>
      <div className="section-label">{title}</div>
      <div className="list">
        {items.map((name) => {
          const on = ticked.has(name);
          return (
            <button key={name} type="button" className="list-row" aria-pressed={on} onClick={() => onTick(name)}>
              <span className={`check${on ? ' on' : ''}`}>{on ? <Icon name="check" /> : null}</span>
              <div className="grow">{name}</div>
            </button>
          );
        })}
      </div>
    </>
  );
}

/** The session page (/session/:type), opened from a reminder or a link. */
export default function Session() {
  const { type } = useParams();
  const meta = SESSIONS[type];
  const navigate = useNavigate();
  if (!meta) return <div className="page"><div className="card empty">Unknown session.</div></div>;
  return (
    <div className="page">
      <button type="button" className="btn ghost small" style={{ paddingInlineStart: 0 }} onClick={() => navigate(-1)}><Icon name="back" /> Back</button>
      <h1 className="page-title" style={{ marginTop: 4 }}>{meta.label}</h1>
      <SessionForm type={type} onSaved={() => navigate('/history')} />
    </div>
  );
}

/** The same form as a sheet over Home (MOVE-2): log a padel match or a
 * recovery walk without leaving the page. */
export function SessionSheet({ type, onClose }) {
  const meta = SESSIONS[type];
  if (!meta) return null;
  return (
    <Sheet title={meta.label} onClose={onClose}>
      <SessionSheetBody type={type} onClose={onClose} />
    </Sheet>
  );
}

function SessionSheetBody({ type, onClose }) {
  const close = useCloseSheet(onClose);
  return <SessionForm type={type} onSaved={close} />;
}

/** "Built from your week: legs and back did the most work." */
function recoveryNote(week) {
  const groups = topGroups(week).map((g) => t(`recovery.group.${g}`));
  if (!groups.length) return t('recovery.allOver');
  return t('recovery.fromWeek', { groups: groups.join(t('recovery.and')) });
}

/** Everything you fill in for a session; `onSaved` runs after it is logged. */
/** Timing the session live: the clock, one pause, and Finish, which puts
 * the time in Minutes. Before it starts: a Start button. */
function LivePanel({ live, other, gymOn, onStart, onFinish }) {
  const time = useSessionClock(live);
  if (live) {
    const paused = Boolean(live.pausedAt);
    return (
      <section className="card stack live-session" aria-label={live.label}>
        <div className="row" style={{ alignItems: 'baseline', gap: 10 }}>
          <span className="live-clock" role="timer" aria-live="off">{time}</span>
          <span className={paused ? 'muted small' : 'accent-line small'}>{paused ? t('session.paused') : t('session.timing')}</span>
        </div>
        <div className="row" style={{ gap: 8 }}>
          <button type="button" className="btn secondary grow" onClick={() => useLiveSession.getState().setPaused(!paused)}>
            <Icon name={paused ? 'play' : 'pause'} /> {paused ? t('shade.resume') : t('shade.pause')}
          </button>
          <button type="button" className="btn grow" onClick={onFinish} aria-label={t('session.finishAria')}><Icon name="check" /> {t('session.finish')}</button>
        </div>
      </section>
    );
  }
  if (gymOn) return <p className="muted small" style={{ margin: '0 4px 12px' }}>{t('session.gymOn')}</p>;
  if (other) {
    return (
      <p className="muted small" style={{ margin: '0 4px 12px' }}>
        {t('session.other', { label: other.label })} <Link to={`/session/${other.type}`}>{t('session.openOther')}</Link>
      </p>
    );
  }
  return (
    <div className="stack" style={{ marginBottom: 12 }}>
      <button type="button" className="btn" onClick={onStart}><Icon name="play" /> {t('session.start')}</button>
      <p className="muted small" style={{ margin: '0 4px' }}>{t('session.startNote')}</p>
    </div>
  );
}

export function SessionForm({ type, onSaved }) {
  const meta = SESSIONS[type];
  const update = useData((s) => s.update);
  const today = useToday();
  const [date, setDate] = useState(today);
  const [homeDay, setHomeDay] = useState(0);
  const [length, setLength] = useState(T.recovery.default);
  const workouts = useData((s) => s.data.workouts);
  const exercises = useData((s) => s.data.exercises);
  const week = useMemo(() => (type === 'recovery' ? weekMuscles(workouts, exercises, T, today) : null), [type, workouts, exercises, today]);
  const rest = useMemo(() => (week ? recoveryPlan(T.recovery, T.cooldown, week, length) : null), [week, length]);
  const [machine, setMachine] = useState(T.cardio_session.label);
  const [minutes, setMinutes] = useState(rest ? rest.minutes : meta?.minutes ?? 30);
  const [rpe, setRpe] = useState('');
  const [result, setResult] = useState(null);
  const [notes, setNotes] = useState('');
  const [ticked, setTicked] = useState(new Set());
  const running = useLiveSession((s) => s.session);
  const live = running?.type === type ? running : null;
  const gymOn = useData((s) => (s.data.workouts || []).some((w) => w.id === s.activeWorkoutId && !w.finished_at));

  // The week can change while the sheet is open (a new log, midnight):
  // keep the minutes and ticks in step with the lines shown.
  const restMinutes = rest?.minutes;
  useEffect(() => {
    if (restMinutes == null) return;
    setMinutes(restMinutes);
    setTicked(new Set());
  }, [restMinutes, rest?.lines.join('|')]); // eslint-disable-line react-hooks/exhaustive-deps
  const tickLocal = (name) => setTicked((s) => { const n = new Set(s); if (n.has(name)) n.delete(name); else n.add(name); return n; });
  // While timed, the ticks live with the session (and its card in the shade);
  // ticking a home exercise starts the rest before the next one.
  const tick = (name) => {
    if (!live) { tickLocal(name); return; }
    useLiveSession.getState().toggle(name);
    const after = useLiveSession.getState().session;
    const restS = restAfter(after, name);
    if (restS > 0) {
      const next = after.rest.find((x) => !after.ticked.includes(x)) || nextItem(after);
      useTimer.getState().start(restS, next.split(' · ')[0], { detail: next.split(' · ')[1] || '', progress: after.label });
    }
  };
  const home = T.home_program[homeDay];
  let sections = [];
  if (type === 'home') {
    sections = [['Warm-up', home.warmup], ['Exercises', home.exercises.map((e) => `${e.name} · ${e.reps}`)], ['Cool-down', home.cooldown]];
  } else if (type === 'recovery') {
    sections = [[t('recovery.steps'), rest.lines]];
  } else if (type === 'cardio') {
    sections = [['Warm-up', T.cardio_session.warmup], ['Cool-down', T.cardio_session.cooldown]];
  }
  const items = live ? live.items : sections.flatMap(([, list]) => list || []);
  const label = live ? live.label : type === 'home' ? home.label : type === 'cardio' ? machine : meta.label;
  const shownTicks = live ? new Set(live.ticked) : ticked;
  const start = () => {
    const rest = type === 'home' ? home.exercises.map((e) => `${e.name} · ${e.reps}`) : [];
    useLiveSession.getState().start({ type, label, groups: sections.filter(([, l]) => l?.length), rest, plannedMin: Number(minutes) || 0 });
  };
  const finish = () => {
    if (!live) return;
    setMinutes(String(minutesOf(live)));
    setTicked(new Set(live.ticked));
    useLiveSession.getState().clear();
  };
  const mins = live ? minutesOf(live) : Number(minutes);
  const rpeN = rpe === '' ? null : Number(rpe);
  const valid = mins >= 1 && mins <= 600 && (rpeN == null || (rpeN >= 1 && rpeN <= 10)) && date <= today;

  const save = () => {
    update((d) => D.logSession(d, {
      date, type, label, durationMin: mins, sessionRpe: rpeN, result: type === 'padel' ? result : null, notes: notes.trim() || null,
      checklist: items.map((name) => ({ item_name: name, completed: shownTicks.has(name) })),
    }));
    if (live) useLiveSession.getState().clear();
    syncHealth().catch(() => {});
    onSaved();
  };

  return (
    <>

      <LivePanel live={live} other={running && !live ? running : null} gymOn={gymOn} onStart={start} onFinish={finish} />
      {type === 'home' && !live ? (
        <div className="seg" style={{ marginBottom: 12 }}>
          {T.home_program.map((d, i) => (
            <button key={d.day_letter} type="button" className={i === homeDay ? 'on' : ''} onClick={() => { setHomeDay(i); setTicked(new Set()); }}>{d.label.replace(' (Home)', '')}</button>
          ))}
        </div>
      ) : null}
      {type === 'home' && !live ? <p className="muted small" style={{ margin: '0 4px 12px' }}>{home.focus}</p> : null}
      {type === 'cardio' && !live ? (
        <section className="card stack">
          <div className="small">{T.cardio_session.target}</div>
          <div className="muted small">{T.cardio_session.frequency_note}</div>
          <label className="field"><span>Machine</span>
            <select value={machine} onChange={(e) => setMachine(e.target.value)}>
              {[T.cardio_session.label, ...T.cardio_alternatives.map((a) => a.split(',')[0])].map((m) => <option key={m}>{m}</option>)}
            </select>
          </label>
        </section>
      ) : null}

      {type === 'recovery' ? (
        <>
          <p className="muted small" style={{ margin: '0 4px 12px' }}>{recoveryNote(week)}</p>
          {live ? null : <div className="seg" role="group" aria-label={t('recovery.length')} style={{ marginBottom: 12 }}>
            {recoveryLengths(T.recovery).map((n) => (
              <button key={n} type="button" className={n === length ? 'on' : ''} aria-pressed={n === length} onClick={() => setLength(n)}>{t('recovery.min', { n })}</button>
            ))}
          </div>}
          <Link className="btn secondary" to={`/follow?src=recovery:${length}`} style={{ marginBottom: 12 }}><Icon name="play" /> {t('recovery.follow', { n: rest.minutes })}</Link>
        </>
      ) : null}
      {type === 'home' ? (
        <div className="row" style={{ gap: 8, marginBottom: 12 }}>
          <Link className="btn secondary small grow" to={`/follow?src=home-warmup:${homeDay}`}><Icon name="play" /> Warm-up</Link>
          <Link className="btn secondary small grow" to={`/follow?src=home-cooldown:${homeDay}`}><Icon name="play" /> Cool-down</Link>
        </div>
      ) : null}
      {(live ? live.groups : sections).map(([title, list]) => <Checklist key={title} title={title} items={list} ticked={shownTicks} onTick={tick} />)}

      <section className="card stack">
        <div className="row">
          <label className="field grow"><span>Minutes</span><input type="number" inputMode="numeric" value={live ? mins : minutes} readOnly={Boolean(live)} onChange={(e) => setMinutes(e.target.value)} /></label>
          <label className="field grow"><span>Effort, 1-10</span><input type="number" inputMode="numeric" min="1" max="10" value={rpe} onChange={(e) => setRpe(e.target.value)} /></label>
        </div>
        {type === 'padel' ? (
          <div className="seg">
            {RESULTS.map(([k, l]) => <button key={k} type="button" className={result === k ? 'on' : ''} onClick={() => setResult(result === k ? null : k)}>{l}</button>)}
          </div>
        ) : null}
        <label className="field"><span>Date</span><input type="date" value={date} max={today} onChange={(e) => setDate(e.target.value)} /></label>
        <label className="field"><span>Notes</span><input type="text" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional" /></label>
        <button type="button" className="btn" disabled={!valid} onClick={save}><Icon name="check" /> Save session</button>
      </section>
    </>
  );
}
