import { Link } from 'react-router';

import { t } from '../lib/i18n.js';
import { portionsOf } from '../lib/portions.js';
import { content } from '../store/useData.js';
import Icon from './Icon.jsx';
import { MealThumb } from './MealPhoto.jsx';
import Sheet from './Sheet.jsx';

const N = content.nutrition;
const itemName = (key) => N.food_names?.[key] || key.replace(/_/g, ' ');

const ACTIONS = {
  recipe: ['book', 'meals.recipe'],
  back: ['back', 'meals.backToPlan'],
  cook: ['flame', 'cook.open'],
  undoCook: ['flame', 'cook.undoRow'],
  add: ['plus', 'extra.add'],
  other: ['meals', 'other.open'],
  change: ['meals', 'other.change'],
};

/** One meal, opened from its row on Meals (red-team 3b, option A): what is
 * in it, then Swap, then every other action as a quiet row. `actions` comes
 * from lib/mealsList.js sheetActions; `onAction(id)` does the work. */
export default function MealSheet({ title, slotLine, opt, custom, hideKcal, swapTo, actions, notes, onAction, onClose }) {
  const kcal = custom ? custom.kcal : Math.round(opt.kcal);
  const protein = custom ? custom.protein : Math.round(opt.protein);
  return (
    <Sheet title={title} onClose={onClose}>
      <div className="msheet-head">
        {custom ? null : <MealThumb photo={opt.photo} />}
        <div className="grow">
          <div className="muted small">{slotLine}</div>
          <div className="muted small">{t(hideKcal ? 'meals.proteinOnly' : 'meals.kcalProtein', { kcal, protein })}</div>
          {notes.map((n) => <div key={n} className="muted small">{n}</div>)}
        </div>
      </div>
      {custom ? null : (
        <>
          <div className="msheet-label">{t('meals.ingredients')}</div>
          <div className="msheet-items">
            {portionsOf(opt).map(([key, n]) => {
              const m = N.foods[key] || null;
              const nm = itemName(key);
              return (
                <div key={key} className="msheet-item">
                  <span className="grow">{nm.charAt(0).toUpperCase() + nm.slice(1)}{n !== 1 ? ` ×${n}` : ''}</span>
                  {m ? <span className="muted">{t(hideKcal ? 'meals.itemProtein' : 'meals.itemMacros', { kcal: Math.round(m[0] * n), protein: Math.round(m[1] * n * 10) / 10 })}</span> : null}
                </div>
              );
            })}
          </div>
          <div className="muted small msheet-total">{t(hideKcal ? 'meals.fullMacrosNoKcal' : 'meals.fullMacros', { kcal: opt.kcal, protein: opt.protein, carbs: opt.carbs, fat: opt.fat })}</div>
          <Link to={swapTo} className="btn msheet-swap"><Icon name="swap" /> {t('meals.swap')}</Link>
        </>
      )}
      <div className="msheet-acts">
        {actions.map((id) => {
          const [icon, key] = ACTIONS[id];
          return (
            <button key={id} type="button" className="msheet-act" onClick={() => onAction(id)}>
              <Icon name={icon} className="icon lead" />
              <span className="grow">{t(key)}</span>
              <Icon name="chev" className="icon chev" />
            </button>
          );
        })}
      </div>
    </Sheet>
  );
}
