import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { syncApi } from "@/features/sync/api";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { queryKeys } from "@/lib/query-keys";

// A pull applies approval decisions, so optimizer data changes too.
const AFFECTED = [queryKeys.sync.all, queryKeys.optimizer.all, queryKeys.dashboard.all];

export function useSyncStatus() {
  return useQuery({
    queryKey: queryKeys.sync.status(),
    queryFn: ({ signal }) => syncApi.status(signal),
  });
}

export function useSyncQueue(page: number) {
  const params = { page, page_size: 20 };
  return useQuery({
    queryKey: queryKeys.sync.queue(params),
    queryFn: ({ signal }) => syncApi.queue(params, signal),
    placeholderData: keepPreviousData,
  });
}

export function useSyncActions() {
  return {
    push: useApiMutation({
      mutationFn: syncApi.push,
      invalidate: AFFECTED,
      success: (r) =>
        `Pushed ${r.pushed}, unchanged ${r.unchanged}, conflicts ${r.conflicts}, failed ${r.failed}`,
    }),
    pull: useApiMutation({
      mutationFn: syncApi.pull,
      invalidate: AFFECTED,
      success: (r) => `Applied ${r.applied}, skipped ${r.skipped}, failed ${r.failed}`,
    }),
    resolve: useApiMutation({
      mutationFn: ({ id, resolution }: { id: string; resolution: "keep_local" | "keep_remote" }) =>
        syncApi.resolve(id, resolution),
      invalidate: AFFECTED,
      success: "Conflict resolved",
    }),
  };
}
