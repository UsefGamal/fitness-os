import { useState } from 'react';

import { t } from '../lib/i18n.js';
import { addSupplement, MAX_SUPP_NAME, MAX_SUPPLEMENTS, removeSupplement, supplementList, takenOn, toggleTaken } from '../lib/supplements.js';
import Icon from './Icon.jsx';

/** Supplements for the day: one tap each. The list is the person's own;
 * Edit adds or removes names. Hidden until someone adds one (a small
 * "Add a supplement" link). */
export default function SupplementCard({ data, update, date, editing: editOn, onEditing, quiet = false }) {
  const list = supplementList(data);
  const taken = new Set(takenOn(data, date));
  const [own, setOwn] = useState(false);
  // Meals opens the editor from its "Add something else" chooser (red-team 3b),
  // so the page can hold the state; elsewhere the card keeps its own.
  const editing = editOn ?? own;
  const setEditing = onEditing ?? setOwn;
  const [name, setName] = useState('');
  const add = (e) => {
    e.preventDefault();
    update((d) => addSupplement(d, name));
    setName('');
  };
  if (!list.length && !editing) {
    if (quiet) return null;
    return <button type="button" className="btn ghost small add-food-btn" onClick={() => setEditing(true)}><Icon name="plus" /> {t('supp.addFirst')}</button>;
  }
  return (
    <section className="card supp-card">
      <div className="row between">
        <h2 className="card-title" style={{ margin: 0 }}>{t('supp.title')}</h2>
        <span className="muted small">{t('supp.count', { n: taken.size, all: list.length })}</span>
      </div>
      <div className="chip-row wrap" role="group" aria-label={t('supp.title')}>
        {list.map((n) => (
          editing
            ? <button key={n} type="button" className="chip-btn" aria-label={t('supp.remove', { name: n })} onClick={() => update((d) => removeSupplement(d, n))}><span>{n}</span><Icon name="x" className="icon" /></button>
            : <button key={n} type="button" className={`chip-btn${taken.has(n) ? ' on' : ''}`} aria-pressed={taken.has(n)} onClick={() => update((d) => toggleTaken(d, date, n))}>{taken.has(n) ? <Icon name="check" className="icon" /> : null}<span>{n}</span></button>
        ))}
      </div>
      {editing ? (
        <form className="row" style={{ gap: 8 }} onSubmit={add}>
          {list.length < MAX_SUPPLEMENTS ? <input type="text" className="grow" value={name} maxLength={MAX_SUPP_NAME} placeholder={t('supp.placeholder')} aria-label={t('supp.name')} onChange={(e) => setName(e.target.value)} /> : null}
          {list.length < MAX_SUPPLEMENTS ? <button type="submit" className="btn secondary small" disabled={!name.trim()}>{t('supp.add')}</button> : null}
          {MAX_SUPPLEMENTS <= list.length ? <span className="muted small grow">{t('supp.full')}</span> : null}
          <button type="button" className="btn small" onClick={() => setEditing(false)}>{t('supp.done')}</button>
        </form>
      ) : <button type="button" className="btn ghost small" onClick={() => setEditing(true)}>{t('supp.edit')}</button>}
    </section>
  );
}
