import { addDays, dayMonth } from '../lib/dates.js';
import { t } from '../lib/i18n.js';
import { PAUSES_PER_YEAR, pauseChoices, pauseWeek, pausesLeft, unpauseWeek } from '../lib/streakPause.js';
import Sheet from './Sheet.jsx';

/** Pause week (UX-12): this week or next, sick or away, so the streak waits. */
export default function PauseSheet({ data, update, today, onClose }) {
  const choices = pauseChoices(data, today);
  const left = pausesLeft(data, today);
  return (
    <Sheet title={t('pause.title')} onClose={onClose}>
      <p className="small" style={{ marginTop: 0 }}>{t('pause.body')}</p>
      <div className="list">
        {choices.map((c, i) => (
          <div key={c.week} className="list-row">
            <div className="grow">
              <div>{t(i === 0 ? 'pause.thisWeek' : 'pause.nextWeek')}</div>
              <div className="meta">{t('pause.range', { from: dayMonth(c.week), to: dayMonth(addDays(c.week, 6)) })}{c.paused ? ` · ${t('pause.paused')}` : ''}</div>
            </div>
            {c.canUndo ? (
              <button type="button" className="btn ghost small" onClick={() => update((d) => unpauseWeek(d, c.week, today))}>{t('pause.undo')}</button>
            ) : (
              <button type="button" className="btn small" disabled={!c.canPause} onClick={() => update((d) => pauseWeek(d, c.week, today))}>{t('pause.do')}</button>
            )}
          </div>
        ))}
      </div>
      <p className="muted small" style={{ marginBottom: 0 }}>{t('pause.left', { n: left, max: PAUSES_PER_YEAR })}</p>
    </Sheet>
  );
}
