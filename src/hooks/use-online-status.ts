/** Keeps the network store in step with the browser's online/offline events. */
import { useEffect } from "react";
import { useNetworkStore } from "@/store/network-store";

export function useOnlineStatus(): void {
  const setBrowserOnline = useNetworkStore((s) => s.setBrowserOnline);
  useEffect(() => {
    const update = () => setBrowserOnline(navigator.onLine);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, [setBrowserOnline]);
}
