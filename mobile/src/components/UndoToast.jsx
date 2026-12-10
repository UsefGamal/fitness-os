import { useEffect } from 'react';

import { t } from '../lib/i18n.js';
import { UNDO_MS, useUndo } from '../store/undo.js';
import { useData } from '../store/useData.js';
import Icon from './Icon.jsx';
import Toast from './Toast.jsx';

/** The 7 s Undo bar after a delete (store/undo.js), the same one the live
 * workout shows after a set is deleted. */
export default function UndoToast() {
  const item = useUndo((s) => s.item);
  const clear = useUndo((s) => s.clear);
  const update = useData((s) => s.update);
  useEffect(() => {
    if (!item) return undefined;
    const id = setTimeout(clear, UNDO_MS);
    return () => clearTimeout(id);
  }, [item, clear]);
  if (!item) return null;
  return (
    <Toast key={item.id} className="undo-toast" role="status" ms={UNDO_MS} onDismiss={clear}>
      {item.label}
      <button type="button" className="undo" onClick={() => { update(item.revert); clear(); }}><Icon name="undo" className="icon" /> {t('workout.undo')}</button>
    </Toast>
  );
}
