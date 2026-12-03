import { t } from '../lib/i18n.js';
import Icon from './Icon.jsx';

/** Home's quiet way in to habits and challenges while Quests is off
 * (FLOW-3): one line on what they are, a way in, and an X to hide it. */
export default function HabitsInviteCard({ onOpen, onHide }) {
  return (
    <section className="card habits-invite" aria-labelledby="habits-invite-title">
      <div className="row between" style={{ gap: 8 }}>
        <div className="grow">
          <strong id="habits-invite-title">{t('invite.title')}</strong>
          <div className="muted small">{t('invite.body')}</div>
        </div>
        <button type="button" className="icon-btn" aria-label={t('invite.hide')} onClick={onHide}><Icon name="x" /></button>
      </div>
      <button type="button" className="btn secondary" style={{ marginTop: 12 }} onClick={onOpen}>{t('invite.open')}</button>
    </section>
  );
}
