// "Set a limit" from a pain note (T-22): the injury areas the safety check
// uses, so swaps keep moves that work them out of the plan. Shared by the
// finished workout (History) and the next run of that session (Workout).
import { useState } from 'react';

import { t } from '../lib/i18n.js';
import { flipArea } from '../lib/injuryMap.js';
import { setInjuryAreas } from '../lib/safety.js';
import Icon from './Icon.jsx';
import { InjuryAreas } from './SafetyQuestions.jsx';
import Sheet from './Sheet.jsx';

export default function PainLimitSheet({ data, update, onClose }) {
  const saved = data.safety?.injury_areas || [];
  const [limits, setLimits] = useState(saved);
  const dirty = limits.join() !== saved.join();
  return (
    <Sheet title={t('pain.limitTitle')} onClose={onClose} dirty={dirty}>
      <div className="stack">
        <p className="muted small" style={{ margin: 0 }}>{t('pain.limitNote')}</p>
        <InjuryAreas picked={limits} onFlip={(area) => setLimits(flipArea(limits, area))} />
        <button type="button" className="btn" onClick={() => { update((d) => setInjuryAreas(d, limits)); onClose(); }}><Icon name="check" /> {t('pain.limitSave')}</button>
      </div>
    </Sheet>
  );
}
