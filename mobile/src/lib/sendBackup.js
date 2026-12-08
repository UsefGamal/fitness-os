// Send backup (audit Q175, privacy F1, qa F4). "Export backup" saves a
// file in Documents on the same phone: if the phone is lost, that copy
// goes with it. A copy only counts as a backup for the reminder once it
// has left the phone: sent through the share sheet (settings.last_sent_at),
// or a checked automatic backup to a folder when that is on.
//
// settings.last_sent_at is new in 1.1.110 and optional: data without it
// has simply never sent a copy, so old files load as they are. The older
// settings.last_backup_at (a Documents save) is kept and still written,
// but no longer quiets the reminder.

const DAY = 24 * 60 * 60 * 1000;

/** When the last copy left the phone (ms), or null. */
export function offPhoneAt(data) {
  const s = data?.settings || {};
  const sent = Number.isFinite(s.last_sent_at) && s.last_sent_at > 0 ? s.last_sent_at : 0;
  const auto = s.auto_backup;
  const checked = auto?.on === true && !auto.last_error && Number.isFinite(auto.last_checked_at) ? auto.last_checked_at : 0;
  return Math.max(sent, checked) || null;
}

/** Whole days since the last copy left the phone, or null for never. A
 * time ahead of the clock counts as today. */
export function offPhoneDays(data, now = Date.now()) {
  const at = offPhoneAt(data);
  return at == null ? null : Math.max(0, Math.floor((now - at) / DAY));
}

/** Record a copy that left the phone. */
export function markSent(data, now = Date.now()) {
  return { ...data, settings: { ...data.settings, last_sent_at: now } };
}

/** The file's name: .json.enc when it is encrypted with the passphrase. */
export function sendFileName(iso, encrypted) {
  return `fitness-os-backup-${iso}.json${encrypted ? '.enc' : ''}`;
}

/** Export backup, then what to show. `save()` writes to Documents and
 * returns its uri (null for a browser download); `send()` opens the share
 * sheet and returns 'shared' | 'cancelled' | 'failed' | 'downloaded'.
 * When the save throws on a phone (Android 8-10 can't write to Documents
 * without a storage permission we don't ask for), the share sheet opens
 * instead.
 * @returns {Promise<{ saved: 'documents' | 'downloaded' | null, sent: string | null }>} */
export async function exportWithFallback({ save, send, native }) {
  try {
    const uri = await save();
    return { saved: uri ? 'documents' : 'downloaded', sent: null };
  } catch {
    if (!native) return { saved: null, sent: 'failed' };
    let sent;
    try {
      sent = await send();
    } catch {
      sent = 'failed';
    }
    return { saved: null, sent };
  }
}

/** Did this send result put a copy off the phone? Only a pick in the
 * share sheet does; a cancel, a failure or a browser download does not. */
export const sentOff = (result) => result === 'shared';
