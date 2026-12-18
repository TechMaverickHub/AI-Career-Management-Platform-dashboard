/** Client-only display preferences (non-sensitive), persisted in localStorage. */
import { create } from "zustand";
import { persist } from "zustand/middleware";

interface PrefsState {
  desktopNotifications: boolean;
  setDesktopNotifications: (on: boolean) => void;
}

export const usePrefsStore = create<PrefsState>()(
  persist(
    (set) => ({
      desktopNotifications: false,
      setDesktopNotifications: (desktopNotifications) => set({ desktopNotifications }),
    }),
    { name: "prefs" },
  ),
);
