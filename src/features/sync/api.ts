/** GitHub synchronisation endpoints (sanitized records only; the token lives in Windows Credential Manager). */
import { apiGet, apiList, apiSend } from "@/lib/api-client";
import type { SyncStatus } from "@/lib/constants";
import type { Narrow, Schema } from "@/types/api";

export type SyncState = Schema<"SyncStatusResponse">;
/** `conflict_data` is an open object in the contract; read its fields defensively. */
export type SyncEvent = Narrow<
  Schema<"SyncEventResponse">,
  { operation: "push" | "pull"; sync_status: SyncStatus }
>;

export const syncApi = {
  status: (signal?: AbortSignal) => apiGet<SyncState>("/sync/status", undefined, signal),
  queue: (params: { page: number; page_size: number }, signal?: AbortSignal) =>
    apiList<SyncEvent>("/sync/queue", params, signal),
  push: () => apiSend<Schema<"PushResponse">>("post", "/sync/github/push"),
  pull: () => apiSend<Schema<"PullResponse">>("post", "/sync/github/pull"),
  resolve: (event_id: string, resolution: Schema<"ResolveConflictInput">["resolution"]) =>
    apiSend<SyncEvent>("post", "/sync/resolve-conflict", { event_id, resolution }),
};
