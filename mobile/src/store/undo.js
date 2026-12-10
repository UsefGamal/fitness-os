// One Undo at a time for a delete outside the live workout (red-team 9):
// a weigh-in, a set in History, an exercise taken out of Plan or My
// Routine. `revert` is a pure change for useData's update().
import { create } from 'zustand';

export const UNDO_MS = 7000;

export const useUndo = create((set) => ({
  /** @type {{ id: number, label: string, revert: (data: any) => any } | null} */
  item: null,
  offer(label, revert) {
    set((s) => ({ item: { id: (s.item?.id || 0) + 1, label, revert } }));
  },
  clear() {
    set({ item: null });
  },
}));

/** Show the Undo bar for a delete that just happened. */
export const offerUndo = (label, revert) => useUndo.getState().offer(label, revert);
