import { useState } from 'react';

import SafetyQuestions from '../components/SafetyQuestions.jsx';
import { todayISO } from '../lib/dates.js';
import { t } from '../lib/i18n.js';
import { answeredAll, applyScreening, skipScreening } from '../lib/safety.js';
import { useData } from '../store/useData.js';

/** The safety check on its own screen (SAFE-1): for a phone that was set up
 * before the check existed, a restored older backup, and "Answer again" in
 * Settings. "Not now" keeps every limit on. */
export default function Screening({ onDone, onCancel }) {
  const update = useData((s) => s.update);
  const gender = useData((s) => s.data?.profile?.gender ?? null);
  // "No jumping for now" starts as it is now, so answering again keeps it
  // unless it is unticked.
  const wasLowImpact = useData((s) => s.data?.safety?.low_impact === true);
  // Injury areas set before (here or from a pain note's "Set a limit",
  // T-22) start ticked, so answering again never drops them unseen.
  const areas = useData((s) => s.data?.safety?.injury_areas);
  const [answers, setAnswers] = useState(() => ({
    ...(wasLowImpact ? { low_impact: true } : {}),
    ...(Array.isArray(areas) && areas.length ? { injury: true, injury_areas: [...areas] } : {}),
  }));
  const ready = answeredAll(answers, gender);
  const save = () => { update((d) => applyScreening(d, answers, todayISO(), gender)); onDone?.(); };
  const skip = () => { update((d) => skipScreening(d, todayISO())); onDone?.(); };
  return (
    <div className="page setup screening">
      <h1 className="page-title">{t('safety.title')}</h1>
      <p className="page-sub">{t('safety.sub')}</p>
      <SafetyQuestions answers={answers} onChange={setAnswers} gender={gender} />
      <div className="stack" style={{ marginTop: 16 }}>
        <button type="button" className="btn" disabled={!ready} onClick={save}>{t('safety.save')}</button>
        {onCancel
          ? <button type="button" className="btn ghost" onClick={onCancel}>{t('safety.cancel')}</button>
          : <button type="button" className="btn ghost" onClick={skip}>{t('safety.skip')}</button>}
      </div>
      {!onCancel ? <p className="muted small" style={{ marginTop: 12 }}>{t('safety.skipNote')}</p> : null}
    </div>
  );
}
