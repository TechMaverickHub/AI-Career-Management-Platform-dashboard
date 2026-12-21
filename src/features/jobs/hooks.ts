import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { jobsApi, type JobImport, type JobListParams, type JobPatch } from "@/features/jobs/api";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { queryKeys } from "@/lib/query-keys";

export function useJobs(params: JobListParams) {
  return useQuery({
    queryKey: queryKeys.jobs.list({ ...params }),
    queryFn: ({ signal }) => jobsApi.list(params, signal),
    placeholderData: keepPreviousData,
  });
}

export function useJobRecommendations(page: number, pageSize = 20) {
  const params = { page, page_size: pageSize };
  return useQuery({
    queryKey: queryKeys.jobs.recommendations(params),
    queryFn: ({ signal }) => jobsApi.recommendations(params, signal),
    placeholderData: keepPreviousData,
  });
}

export function useJob(id: string) {
  return useQuery({
    queryKey: queryKeys.jobs.detail(id),
    queryFn: ({ signal }) => jobsApi.detail(id, signal),
    staleTime: 60_000,
  });
}

export function useImportJob() {
  return useApiMutation({
    mutationFn: (body: JobImport) => jobsApi.import(body),
    invalidate: [queryKeys.jobs.all, queryKeys.dashboard.all],
    success: (r) =>
      r.meta.duplicate ? "Already imported — opened the existing job" : "Job imported",
    silentErrors: true,
  });
}

/** Not optimistic: the backend refuses a duplicate (409) and an `applied` status change. */
export function useUpdateJob(id: string) {
  return useApiMutation({
    mutationFn: (body: JobPatch) => jobsApi.update(id, body),
    invalidate: [queryKeys.jobs.all, queryKeys.dashboard.all],
    success: "Job updated",
    silentErrors: true,
  });
}

export function useDeleteJob() {
  return useApiMutation({
    mutationFn: (id: string) => jobsApi.remove(id),
    invalidate: [queryKeys.jobs.all, queryKeys.dashboard.all],
    success: "Job deleted",
  });
}

export function useEvaluateJob(id: string) {
  return useApiMutation({
    mutationFn: () => jobsApi.evaluate(id),
    invalidate: [queryKeys.jobs.all, queryKeys.dashboard.all],
    success: (s) => `Scored ${s.overall_score}/100`,
  });
}

export function useExplainJob(id: string) {
  return useApiMutation({
    mutationFn: () => jobsApi.explain(id),
    invalidate: [queryKeys.jobs.detail(id)],
    success: "Explanation ready",
  });
}

export function useFeeds() {
  return useQuery({
    queryKey: queryKeys.jobs.feeds(),
    queryFn: ({ signal }) => jobsApi.feeds(signal),
  });
}

export function useFeedMutations() {
  const invalidate = [queryKeys.jobs.feeds()];
  return {
    create: useApiMutation({
      mutationFn: jobsApi.createFeed,
      invalidate,
      success: "Feed added",
      silentErrors: true,
    }),
    update: useApiMutation({
      mutationFn: ({ id, body }: { id: string; body: { enabled?: boolean } }) =>
        jobsApi.updateFeed(id, body),
      invalidate,
    }),
    remove: useApiMutation({
      mutationFn: (id: string) => jobsApi.deleteFeed(id),
      invalidate,
      success: "Feed removed",
    }),
    refresh: useApiMutation({
      mutationFn: () => jobsApi.refresh(),
      invalidate,
      success: "Collection started",
    }),
  };
}

/** Polls a collection run until it leaves `running`. */
export function useCollectionRun(id: string | null) {
  return useQuery({
    queryKey: queryKeys.jobs.run(id ?? ""),
    queryFn: ({ signal }) => jobsApi.run(id ?? "", signal),
    enabled: Boolean(id),
    refetchInterval: (q) => (q.state.data?.status === "running" ? 3000 : false),
  });
}

export function useMarketInsights() {
  return useQuery({
    queryKey: queryKeys.jobs.insights(),
    queryFn: ({ signal }) => jobsApi.insights(signal),
  });
}
