// Send backup and Export backup (audit Q175, privacy F1). The decisions
// are in lib/sendBackup.js; this file hands them the phone.
import { todayISO } from '../lib/dates.js';
import { toDataFile } from '../lib/dataFile.js';
import { t } from '../lib/i18n.js';
import { exportWithFallback, markSent, onceAtATime, sendFileName, sentOff } from '../lib/sendBackup.js';
import { sendableBackup } from './autoBackup.js';
import { saveExport } from './mirror.js';
import { isNative } from './native.js';
import { shareBackupFile } from './share.js';
import { useData } from './useData.js';

/** Open the share sheet with the full backup. A pick there records the
 * copy as sent off the phone. Returns the share result. A second tap
 * while the sheet is open gets the first one's result. */
export const sendBackup = onceAtATime(async () => {
  const data = useData.getState().data;
  let file;
  try {
    file = await sendableBackup(data);
  } catch {
    return 'failed';
  }
  const result = await shareBackupFile(t('send.title'), sendFileName(todayISO(), file.encrypted), file.text);
  if (sentOff(result)) useData.getState().update((d) => markSent(d));
  return result;
});

/** Export backup: Documents on the phone, or the share sheet when that
 * write is refused (Android 8-10). One at a time, like Send. */
export const exportBackup = onceAtATime(async () => {
  const data = useData.getState().data;
  const out = await exportWithFallback({
    save: () => saveExport(`fitness-os-backup-${todayISO()}.json`, toDataFile(data)),
    send: sendBackup,
    native: isNative(),
  });
  if (out.saved) useData.getState().update((d) => ({ ...d, settings: { ...d.settings, last_backup_at: Date.now() } }));
  return out;
});
