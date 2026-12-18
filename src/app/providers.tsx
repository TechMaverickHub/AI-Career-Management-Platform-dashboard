/** App-wide providers: React Query, tooltips, toasts, theme and session wiring. */
import { QueryClientProvider, type QueryClient } from "@tanstack/react-query";
import { useEffect, type ReactNode } from "react";
import { Toaster } from "sonner";
import { TooltipProvider } from "@/components/ui/menu";
import { useDesktopNotifications } from "@/features/notifications/hooks";
import { useOnlineStatus } from "@/hooks/use-online-status";
import { setUnauthorizedHandler } from "@/lib/api-client";
import { useAuthStore } from "@/store/auth-store";
import { applyTheme, useThemeStore } from "@/store/theme-store";

function useThemeSync(): "light" | "dark" | "system" {
  const mode = useThemeStore((s) => s.mode);
  useEffect(() => {
    applyTheme(mode);
    if (mode !== "system" || typeof window.matchMedia !== "function") return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => applyTheme("system");
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [mode]);
  return mode;
}

/** Side effects that need the query client and router-independent stores. */
function AppEffects({
  queryClient,
  onSessionExpired,
}: {
  queryClient: QueryClient;
  onSessionExpired: () => void;
}) {
  useOnlineStatus();
  useDesktopNotifications();
  useEffect(() => {
    setUnauthorizedHandler(() => {
      useAuthStore.getState().clear();
      queryClient.clear();
      onSessionExpired();
    });
  }, [queryClient, onSessionExpired]);
  return null;
}

export function AppProviders({
  queryClient,
  onSessionExpired,
  children,
}: {
  queryClient: QueryClient;
  onSessionExpired: () => void;
  children: ReactNode;
}) {
  const mode = useThemeSync();
  const resolved = mode === "system" ? undefined : mode;
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider delayDuration={300}>
        <AppEffects queryClient={queryClient} onSessionExpired={onSessionExpired} />
        {children}
        <Toaster
          position="bottom-right"
          richColors
          closeButton
          {...(resolved ? { theme: resolved } : { theme: "system" })}
        />
      </TooltipProvider>
    </QueryClientProvider>
  );
}
