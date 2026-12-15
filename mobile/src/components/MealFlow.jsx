import { Link } from 'react-router';

import { t } from '../lib/i18n.js';
import { swapDiff } from '../lib/mealLibrary.js';
import { fitOption } from '../lib/portions.js';
import { content } from '../store/useData.js';
import Icon from './Icon.jsx';
import { diffText, reasonText } from './MealRow.jsx';
import { useMealPhoto } from './useMealPhoto.js';

const N = content.nutrition;

// Meal swap (Dec 2026): "Recommended for you" as cover flow cards. The meal's
// photo fills the card, dimmed toward the bottom with a soft glow; a meal
// with no photo (or one that didn't ship) gets a drawn plate instead.
function FlowCard({ meal, fit, hideKcal, to, reasons, vs }) {
  const { shown, onError } = useMealPhoto(meal.photo);
  const m = fitOption(meal, fit, N);
  const why = reasonText(reasons);
  const diff = diffText(swapDiff(m, vs), hideKcal);
  return (
    <Link to={to} className="flow-card" role="listitem">
      {shown ? <img className="flow-photo" src={shown.file} alt="" loading="lazy" decoding="async" onError={onError} /> : <span className="flow-plate" aria-hidden="true"><Icon name="meals" /></span>}
      {why ? <span className="flow-chip">{why}</span> : null}
      {hideKcal ? null : <span className="flow-kcal">{Math.round(m.kcal)}<small>{t('flow.kcal')}</small></span>}
      <span className="flow-name">{meal.name}</span>
      <span className="flow-meta">{t('flow.meta', { protein: Math.round(m.protein), min: meal.minutes })}</span>
      {diff ? <span className="flow-meta" dir="auto">{diff}</span> : null}
    </Link>
  );
}

export default function MealFlow({ recs, fit, hideKcal, detail, vs }) {
  return (
    <div className="flow" role="list" aria-label={t('lib.recommended')}>
      {recs.map((r) => <FlowCard key={r.meal.key} meal={r.meal} fit={fit} hideKcal={hideKcal} to={detail(r.meal.key)} reasons={r.reasons} vs={vs} />)}
    </div>
  );
}
