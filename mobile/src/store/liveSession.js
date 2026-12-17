// The "Do something else" session timed live (lib/liveSession.js), kept
// outside its page so it keeps running while you look elsewhere, and in
// localStorage so it comes back if the phone kills the app. The workout
// card in the shade (store/workoutShade.js) shows it while no gym workout runs.
import { create } from 'zustand';

import { newSession, restoreSession, setPaused, toggleItem } from '../lib/liveSession.js';

const KEY = 'fitness-os-live-session';

function restore() {
  try {
    return restoreSession(JSON.parse(localStorage.getItem(KEY) || 'null'));
  } catch {
    return null;
  }
}

function keep(s) {
  try {
    if (s) localStorage.setItem(KEY, JSON.stringify(s));
    else localStorage.removeItem(KEY);
  } catch {
    // No storage: the session just isn't kept.
  }
}

export const useLiveSession = create((set, get) => {
  const put = (session) => {
    keep(session);
    set({ session });
  };
  return {
    session: restore(),
    /** @param {Parameters<typeof newSession>[0]} p */
    start(p) { put(newSession(p)); },
    /** Pause or resume from `at` (a tap in the shade carries its own time). */
    setPaused(paused, at = Date.now()) {
      const s = get().session;
      const next = setPaused(s, paused, at);
      if (next !== s) put(next);
    },
    toggle(name) {
      const s = get().session;
      const next = toggleItem(s, name);
      if (next !== s) put(next);
    },
    clear() { put(null); },
  };
});
