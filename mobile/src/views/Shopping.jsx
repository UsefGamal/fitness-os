import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router';

import Icon from '../components/Icon.jsx';
import { addDays, formatDate } from '../lib/dates.js';
import * as D from '../lib/data.js';
import { t } from '../lib/i18n.js';
import { mealStart } from '../lib/meals.js';
import { dayFor } from '../lib/mealLibrary.js';
import { planFit } from '../lib/portions.js';
import { picksFrom, shoppingList, shoppingStart } from '../lib/shopping.js';
import { content, useData } from '../store/useData.js';
import { useToday } from '../store/today.js';
import { shoppingDay } from '../lib/leftovers.js';

export default function Shopping() {
  const data = useData((s) => s.data);
  const update = useData((s) => s.update);
  const navigate = useNavigate();
  const today = useToday();
  // The list's first day: its ticks stay with it (lib/shopping.js).
  const week = shoppingStart(data.shopping, today);
  // Only the option picked for each meal, A when nothing is picked (UX-18).
  const planStart = mealStart(data, content.nutrition);
  // Portions fitted to the person's target (FIT-1), so the list buys what the Meals page shows.
  const groups = useMemo(() => {
    const fit = planFit(data, content.nutrition, today);
    // Swaps from the meal library count too (lib/mealLibrary.js).
    // Cooked twice: bought double on the day, nothing for the leftover (lib/leftovers.js).
    const dayOf = (date) => shoppingDay(dayFor(date, data, content.nutrition, today, fit).day, date, data);
    return shoppingList(week, content.nutrition, 7, picksFrom(data.meal_logs), planStart, dayOf);
  }, [today, week, data, planStart]);
  const checked = D.shoppingChecked(data, week);
  const total = groups.reduce((n, g) => n + g.items.length, 0);
  const got = groups.reduce((n, g) => n + g.items.filter((i) => checked.has(i.key)).length, 0);

  return (
    <div className="page">
      <button type="button" className="btn ghost small" style={{ paddingInlineStart: 0 }} onClick={() => navigate(-1)}><Icon name="back" /> Back</button>
      <h1 className="page-title" style={{ marginTop: 4 }}>Shopping list</h1>
      <p className="page-sub">{t('shop.range', { from: formatDate(week), to: formatDate(addDays(week, 6)) })} <Link to="/meals" style={{ textDecoration: 'underline' }}>{t('shop.change')}</Link></p>
      <section className="card">
        <div className="row between" style={{ marginBottom: 10 }}>
          <strong>{got} of {total} in the basket</strong>
          {got || data.shopping?.checked?.length ? <button type="button" className="btn ghost small" onClick={() => update((d) => ({ ...d, shopping: { week, checked: [] } }))}>Clear</button> : null}
        </div>
        <div className="progress"><span style={{ transform: `scaleX(${(total ? (got / total) * 100 : 0) / 100})` }} /></div>
      </section>
      {groups.map((g) => (
        <div key={g.name}>
          <div className="section-label">{g.name}</div>
          <div className="list">
            {g.items.map((i) => {
              const on = checked.has(i.key);
              return (
                <button key={i.key} type="button" className="list-row" aria-pressed={on} onClick={() => update((d) => D.toggleShopping(d, week, i.key))}>
                  <span className={`check${on ? ' on' : ''}`}>{on ? <Icon name="check" /> : null}</span>
                  <div className="grow" style={on ? { color: 'var(--muted)', textDecoration: 'line-through' } : null}>{i.name}</div>
                  <span className="meta">{i.qty}</span>
                </button>
              );
            })}
          </div>
        </div>
      ))}
      <p className="muted small" style={{ margin: '0 16px' }}>{t('shop.resetNote')}</p>
    </div>
  );
}
