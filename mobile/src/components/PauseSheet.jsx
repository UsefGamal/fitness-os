import { addDays, dayMonth } from '../lib/dates.js';
import { t } from '../lib/i18n.js';
import { nextPauseBack, PAUSES_PER_YEAR, pauseChoices, pauseWeek, pausesLeft, unpauseWeek } from '../lib/streakPause.js';
import Sheet from './Sheet.jsx';

/** Pause week (UX-12): this week or next, sick or away, so the streak waits. */
export default function PauseSheet({ data, update, today, onClose }) {
  const choices = pauseChoices(data, today);
  const left = pausesLeft(data, today);
  const back = left ? null : nextPauseBack(data, today);
  const name = (c) => t(c.when === 'last' ? 'pause.lastWeek' : c.when === 'this' ? 'pause.thisWeek' : 'pause.nextWeek');
  const range = (w) => ({ from: dayMonth(w), to: dayMonth(addDays(w, 6)) });
  return (
    <Sheet title={t('pause.title')} onClose={onClose}>
      <p className="small" style={{ marginTop: 0 }}>{t('pause.body')}</p>
      <div className="list">
        {choices.map((c) => (
          <div key={c.week} className="list-row">
            <div className="grow">
              <div>{name(c)}</div>
              <div className="meta">{t(c.paused ? 'pause.rangePaused' : 'pause.range', range(c.week))}</div>
            </div>
            {c.canUndo ? (
              <button type="button" className="btn ghost small" aria-label={t('pause.undoAria', { week: name(c), ...range(c.week) })} onClick={() => update((d) => unpauseWeek(d, c.week, today))}>{t('pause.undo')}</button>
            ) : (
              <button type="button" className="btn small" aria-label={t('pause.doAria', { week: name(c), ...range(c.week) })} disabled={!c.canPause} onClick={() => update((d) => pauseWeek(d, c.week, today))}>{t('pause.do')}</button>
            )}
          </div>
        ))}
      </div>
      <p className="muted small" style={{ marginBottom: 0 }}>{t('pause.left', { n: left, max: PAUSES_PER_YEAR })}{back ? ` ${t('pause.nextBack', { date: dayMonth(back) })}` : ''}</p>
    </Sheet>
  );
}
