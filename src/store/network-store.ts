/** Connectivity: browser online state and whether the API answered the last request. */
import { create } from "zustand";

interface NetworkState {
  browserOnline: boolean;
  apiReachable: boolean;
  setBrowserOnline: (online: boolean) => void;
  setApiReachable: (reachable: boolean) => void;
}

export const useNetworkStore = create<NetworkState>()((set) => ({
  browserOnline: typeof navigator === "undefined" ? true : navigator.onLine,
  apiReachable: true,
  setBrowserOnline: (browserOnline) => set({ browserOnline }),
  setApiReachable: (apiReachable) => set({ apiReachable }),
}));

export function useIsOffline(): boolean {
  return useNetworkStore((s) => !s.browserOnline || !s.apiReachable);
}
