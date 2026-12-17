/** dashboard endpoints. The overview response only grows; every section is optional here. */
import { apiGet, apiList } from "@/lib/api-client";

export interface Overview {
  profile?: {
    completeness_percent: number;
    missing_fields: string[];
    latest_snapshot_version: number | null;
    updated_at: string | null;
  };
  activity?: { events_last_7_days: number; last_login_at: string | null };
  jobs?: { total: number; by_status: Record<string, number> };
  applications?: { total: number; by_status: Record<string, number>; follow_ups_due: number };
  skills?: { total: number; verified: number };
  learning?: { by_status: Record<string, number>; hours_total: number };
  interviews?: { total: number; upcoming: number; next_scheduled_at: string | null };
  notifications?: { unread: number };
}

export interface ActivityEvent {
  id: string;
  event_type: string;
  entity_type: string | null;
  entity_id: string | null;
  summary: string;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface Health {
  status: "ok" | "degraded";
  database: string;
  migrations: { current: string | null; head: string | null; up_to_date: boolean };
  version: string;
  providers?: Record<string, "configured" | "not_configured">;
}

export const dashboardApi = {
  overview: (signal?: AbortSignal) => apiGet<Overview>("/dashboard/overview", undefined, signal),
  activity: (params: { page: number; page_size: number }, signal?: AbortSignal) =>
    apiList<ActivityEvent>("/dashboard/activity", params, signal),
  health: (signal?: AbortSignal) => apiGet<Health>("/dashboard/health", undefined, signal),
};
