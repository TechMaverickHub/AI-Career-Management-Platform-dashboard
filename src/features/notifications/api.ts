/** notifications endpoints. The system creates notifications; the UI only reads and marks them. */
import { apiList, apiSend } from "@/lib/api-client";
import type { NotificationType, Priority } from "@/lib/constants";
import type { Narrow, Schema } from "@/types/api";

export type AppNotification = Narrow<
  Schema<"NotificationResponse">,
  { notification_type: NotificationType; priority: Priority; channel: "in_app" | "telegram" }
>;

export interface NotificationParams {
  page: number;
  page_size: number;
  read?: string;
  priority?: string;
  notification_type?: string;
}

export const notificationsApi = {
  list: (params: NotificationParams, signal?: AbortSignal) =>
    apiList<AppNotification>("/notifications", { ...params }, signal),
  markRead: (id: string) => apiSend<AppNotification>("patch", `/notifications/${id}/read`),
  markAllRead: () => apiSend<Schema<"ReadAllResponse">>("post", "/notifications/read-all"),
};

export const NOTIFICATION_LABELS: Record<NotificationType, string> = {
  follow_up_due: "Follow-up due",
  interview_upcoming: "Interview soon",
  naukri_action_required: "Naukri action required",
};

/** Where a notification's subject lives in the app, if it has a page. */
export function notificationTarget(n: AppNotification): string | null {
  if (n.notification_type === "naukri_action_required") return "/profile-optimizer";
  if (!n.entity_id) return null;
  if (n.entity_type === "application") return `/applications/${n.entity_id}`;
  if (n.entity_type === "interview") return `/interviews/${n.entity_id}`;
  return null;
}
