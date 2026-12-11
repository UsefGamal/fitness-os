// Habits and challenges on Home (FLOW-3). New installs start with Quests off
// (setup.questsOffForNew: a "0 / 7" nobody asked for reads as failing), so
// Home shows one quiet card instead: open them, or hide the card for good.
import { questsOn } from './quests.js';

/** The card shows while Quests is off by default (questsOffForNew stamps
 * habits_invite) and it was never hidden. Not on setup day (T-08): the
 * first look at Home has one card, the first week's. */
export function showHabitsInvite(data, today = null) {
  const inv = data?.settings?.habits_invite;
  if (today && data?.setup?.done_on === today) return false;
  return !questsOn(data) && Boolean(inv) && !inv.hidden;
}

/** "Hide": gone from Home; Quests stays in Settings. */
export function hideHabitsInvite(data) {
  return { ...data, settings: { ...data.settings, habits_invite: { hidden: true } } };
}

/** "Take a look": Quests on, so ticks and challenges count from now on. */
export function openHabits(data) {
  const modules = { ...(data.settings?.modules || {}), quests: true };
  return { ...data, settings: { ...data.settings, modules } };
}
