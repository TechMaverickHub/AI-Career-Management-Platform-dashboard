import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { notificationsApi, type NotificationParams } from "@/features/notifications/api";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { queryKeys } from "@/lib/query-keys";
import { hasValidSession, useAuthStore } from "@/store/auth-store";
import { usePrefsStore } from "@/store/prefs-store";

const AFFECTED = [queryKeys.notifications.all, queryKeys.dashboard.all];

export function useNotifications(
  params: NotificationParams,
  refetchInterval: number | false = false,
) {
  return useQuery({
    queryKey: queryKeys.notifications.list({ ...params }),
    queryFn: ({ signal }) => notificationsApi.list(params, signal),
    placeholderData: keepPreviousData,
    refetchInterval,
  });
}

/** Read state is set once by the backend; safe to show at once (UI.md optimistic rule). */
export function useMarkRead() {
  return useApiMutation({
    mutationFn: (id: string) => notificationsApi.markRead(id),
    invalidate: AFFECTED,
  });
}

export function useMarkAllRead() {
  return useApiMutation({
    mutationFn: () => notificationsApi.markAllRead(),
    invalidate: AFFECTED,
    success: (r) => `${r.updated} marked as read`,
  });
}

/**
 * Browser notifications for new unread items, when the user enabled them and granted
 * permission. Items present at start-up are not re-announced.
 */
export function useDesktopNotifications(): void {
  const enabled = usePrefsStore((s) => s.desktopNotifications);
  const signedIn = useAuthStore(hasValidSession);
  const supported = typeof window !== "undefined" && "Notification" in window;
  const active = enabled && signedIn && supported && Notification.permission === "granted";
  const query = useNotifications(
    { page: 1, page_size: 20, read: "false" },
    active ? 60_000 : false,
  );
  const seen = useRef<Set<string> | null>(null);

  useEffect(() => {
    if (!active || !query.data) return;
    const items = query.data.items;
    if (seen.current === null) {
      seen.current = new Set(items.map((n) => n.id));
      return;
    }
    for (const n of items) {
      if (seen.current.has(n.id)) continue;
      seen.current.add(n.id);
      new Notification(n.title, { body: n.message, tag: n.id });
    }
  }, [active, query.data]);
}
