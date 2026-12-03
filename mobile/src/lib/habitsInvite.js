// Habits and challenges on Home (FLOW-3). New installs start with Quests off
// (setup.questsOffForNew: a "0 / 7" nobody asked for reads as failing), so
// Home shows one quiet card instead: open them, or hide the card for good.
import { questsOn } from './quests.js';

/** The card shows while Quests is off by default (questsOffForNew stamps
 * habits_invite) and it was never hidden. */
export function showHabitsInvite(data) {
  const inv = data?.settings?.habits_invite;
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
