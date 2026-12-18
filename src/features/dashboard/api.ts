/** dashboard endpoints. */
import { apiGet, apiList } from "@/lib/api-client";
import type { Schema } from "@/types/api";

export type Overview = Schema<"DashboardOverview">;
export type ActivityEvent = Schema<"AuditEventResponse">;
export type Health = Schema<"DashboardHealth">;

export const dashboardApi = {
  overview: (signal?: AbortSignal) => apiGet<Overview>("/dashboard/overview", undefined, signal),
  activity: (params: { page: number; page_size: number }, signal?: AbortSignal) =>
    apiList<ActivityEvent>("/dashboard/activity", params, signal),
  health: (signal?: AbortSignal) => apiGet<Health>("/dashboard/health", undefined, signal),
};
