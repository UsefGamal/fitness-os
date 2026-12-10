// One Undo at a time for a delete outside the live workout (red-team 9):
// a weigh-in, a set in History, an exercise taken out of Plan or My
// Routine. `revert` is a pure change for useData's update().
import { create } from 'zustand';

import { announce } from '../lib/announce.js';
import { useData } from './useData.js';

export const UNDO_MS = 7000;

export const useUndo = create((set) => ({
  /** @type {{ id: number, label: string, revert: (data: any) => any, endsAt: number, data: any } | null} */
  item: null,
  offer(label, revert) {
    // `data`: the data just after the delete. Any later change (another
    // edit, an import, a watch sync) ends the Undo, so it can never put
    // back an old copy over newer work.
    set((s) => ({ item: { id: (s.item?.id || 0) + 1, label, revert, endsAt: Date.now() + UNDO_MS, data: useData.getState().data } }));
    announce(label);
  },
  clear() {
    set({ item: null });
  },
}));

/** Show the Undo bar for a delete that just happened. */
export const offerUndo = (label, revert) => useUndo.getState().offer(label, revert);
