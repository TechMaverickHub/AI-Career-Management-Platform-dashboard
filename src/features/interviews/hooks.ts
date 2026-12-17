import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  interviewsApi,
  type InterviewInput,
  type InterviewListParams,
} from "@/features/interviews/api";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { isApiError } from "@/lib/errors";
import { queryKeys } from "@/lib/query-keys";

const AFFECTED = [queryKeys.interviews.all, queryKeys.dashboard.all];

export function useInterviews(params: InterviewListParams) {
  return useQuery({
    queryKey: queryKeys.interviews.list({ ...params }),
    queryFn: ({ signal }) => interviewsApi.list(params, signal),
    placeholderData: keepPreviousData,
  });
}

export function useInterview(id: string) {
  return useQuery({
    queryKey: queryKeys.interviews.detail(id),
    queryFn: ({ signal }) => interviewsApi.detail(id, signal),
  });
}

/** 404 means "no preparation yet", which is an empty state, not an error. */
export function usePreparation(id: string) {
  return useQuery({
    queryKey: queryKeys.interviews.preparation(id),
    queryFn: async ({ signal }) => {
      try {
        return await interviewsApi.preparation(id, signal);
      } catch (error) {
        if (isApiError(error) && error.code === "NOT_FOUND") return null;
        throw error;
      }
    },
  });
}

export function useCreateInterview() {
  return useApiMutation({
    mutationFn: (body: InterviewInput & { application_id: string }) => interviewsApi.create(body),
    invalidate: AFFECTED,
    success: "Interview added",
    silentErrors: true,
  });
}

export function useUpdateInterview() {
  return useApiMutation({
    mutationFn: ({ id, body }: { id: string; body: Partial<InterviewInput> }) =>
      interviewsApi.update(id, body),
    invalidate: AFFECTED,
    success: "Interview saved",
    silentErrors: true,
  });
}

export function usePrepareInterview(id: string) {
  return useApiMutation({
    mutationFn: () => interviewsApi.prepare(id),
    invalidate: [queryKeys.interviews.preparation(id)],
    success: "Preparation ready",
  });
}
