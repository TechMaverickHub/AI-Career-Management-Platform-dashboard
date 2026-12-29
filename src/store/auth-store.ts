/** Session: bearer token, its expiry and the signed-in user. Mirrored to localStorage. */
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export interface SessionUser {
  id: string;
  username: string;
}

interface AuthState {
  token: string | null;
  expiresAt: number | null;
  user: SessionUser | null;
  setSession: (token: string, expiresInSeconds: number) => void;
  setUser: (user: SessionUser) => void;
  clear: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      expiresAt: null,
      user: null,
      setSession: (token, expiresInSeconds) =>
        set({ token, expiresAt: Date.now() + expiresInSeconds * 1000 }),
      setUser: (user) => set({ user }),
      clear: () => set({ token: null, expiresAt: null, user: null }),
    }),
    // localStorage so closing the browser does not sign out; the token still expires.
    { name: "auth", storage: createJSONStorage(() => localStorage) },
  ),
);

// Follow login and logout in other tabs, so a stale tab cannot overwrite a newer session.
window.addEventListener("storage", (event) => {
  if (event.key === "auth") void useAuthStore.persist.rehydrate();
});

/** A token past its expiry is treated as absent; the backend would reject it anyway. */
export function hasValidSession(state: Pick<AuthState, "token" | "expiresAt">): boolean {
  return Boolean(state.token) && (state.expiresAt ?? 0) > Date.now();
}
