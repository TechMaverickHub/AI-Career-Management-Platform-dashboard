/** GitHub synchronisation endpoints (sanitized records only; the token lives in Windows Credential Manager). */
import { apiGet, apiList, apiSend } from "@/lib/api-client";
import type { SyncStatus } from "@/lib/constants";

export interface SyncState {
  configured: boolean;
  repo: string | null;
  branch: string | null;
  last_push_at: string | null;
  last_pull_at: string | null;
  events: Partial<Record<SyncStatus, number>>;
}

export interface SyncEvent {
  id: string;
  entity_type: string;
  entity_id: string;
  operation: "push" | "pull";
  idempotency_key: string;
  sync_status: SyncStatus;
  conflict_data: { path?: string; remote_sha?: string; resolution?: string; error?: string } | null;
  created_at: string;
  synchronized_at: string | null;
}

export const syncApi = {
  status: (signal?: AbortSignal) => apiGet<SyncState>("/sync/status", undefined, signal),
  queue: (params: { page: number; page_size: number }, signal?: AbortSignal) =>
    apiList<SyncEvent>("/sync/queue", params, signal),
  push: () =>
    apiSend<{ pushed: number; unchanged: number; conflicts: number; failed: number }>(
      "post",
      "/sync/github/push",
    ),
  pull: () =>
    apiSend<{ applied: number; skipped: number; failed: number }>("post", "/sync/github/pull"),
  resolve: (event_id: string, resolution: "keep_local" | "keep_remote") =>
    apiSend<SyncEvent>("post", "/sync/resolve-conflict", { event_id, resolution }),
};
