import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { optimizerApi, type RecommendationParams } from "@/features/profile-optimizer/api";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { queryKeys } from "@/lib/query-keys";

// An approval can change skills (verified_skill) or memory (career_memory) as well.
const AFFECTED = [
  queryKeys.optimizer.all,
  queryKeys.dashboard.all,
  queryKeys.skills.all,
  queryKeys.assistant.all,
];

export function useRecommendations(params: RecommendationParams) {
  return useQuery({
    queryKey: queryKeys.optimizer.recommendations({ ...params }),
    queryFn: ({ signal }) => optimizerApi.recommendations(params, signal),
    placeholderData: keepPreviousData,
  });
}

export function useRecommendation(id: string | null) {
  return useQuery({
    queryKey: queryKeys.optimizer.recommendation(id ?? ""),
    queryFn: ({ signal }) => optimizerApi.recommendation(id ?? "", signal),
    enabled: Boolean(id),
  });
}

export function useUpdates(params: { page: number; page_size: number; status?: string }) {
  return useQuery({
    queryKey: queryKeys.optimizer.updates({ ...params }),
    queryFn: ({ signal }) => optimizerApi.updates(params, signal),
    placeholderData: keepPreviousData,
    refetchInterval: 60_000,
  });
}

export function useEvaluateProfile() {
  return useApiMutation({
    mutationFn: () => optimizerApi.evaluate(),
    invalidate: AFFECTED,
    success: (r) =>
      `Evaluation done: ${r.created.length} new suggestion${r.created.length === 1 ? "" : "s"}`,
  });
}

export function useDecision() {
  return useApiMutation({
    mutationFn: ({ id, action }: { id: string; action: "approve" | "reject" | "alternative" }) =>
      optimizerApi[action](id),
    invalidate: AFFECTED,
    success: (r) =>
      r.status === "approved"
        ? "Approved"
        : r.status === "rejected"
          ? "Rejected"
          : "New suggestion ready",
  });
}

export function useEditRecommendation() {
  return useApiMutation({
    mutationFn: ({ id, content }: { id: string; content: string }) =>
      optimizerApi.edit(id, content),
    invalidate: AFFECTED,
    success: "Suggestion edited — still pending your approval",
    silentErrors: true,
  });
}

export function useUpdateAction() {
  return useApiMutation({
    mutationFn: ({ id, action }: { id: string; action: "markSaved" | "retry" | "cancel" }) =>
      optimizerApi[action](id),
    invalidate: [queryKeys.optimizer.all, queryKeys.dashboard.all],
    success: "Update status changed",
  });
}
