import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { learningApi, type ActivityInput, type ActivityListParams } from "@/features/learning/api";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { isApiError } from "@/lib/errors";
import { queryKeys } from "@/lib/query-keys";

const AFFECTED = [queryKeys.learning.all, queryKeys.dashboard.all];

/** 404 means no roadmap has been generated yet. */
export function useRoadmap() {
  return useQuery({
    queryKey: queryKeys.learning.roadmap(),
    queryFn: async ({ signal }) => {
      try {
        return await learningApi.roadmap(signal);
      } catch (error) {
        if (isApiError(error) && error.code === "NOT_FOUND") return null;
        throw error;
      }
    },
  });
}

export function useActivities(params: ActivityListParams) {
  return useQuery({
    queryKey: queryKeys.learning.activities({ ...params }),
    queryFn: ({ signal }) => learningApi.activities(params, signal),
    placeholderData: keepPreviousData,
  });
}

export function useGenerateRoadmap() {
  return useApiMutation({
    mutationFn: () => learningApi.generate(),
    invalidate: AFFECTED,
    success: "Roadmap generated",
  });
}

export function useAdoptItem() {
  return useApiMutation({
    mutationFn: ({ roadmapId, position }: { roadmapId: string; position: number }) =>
      learningApi.adopt(roadmapId, position),
    invalidate: AFFECTED,
    success: "Added to your learning activities",
  });
}

export function useSaveActivity() {
  return useApiMutation({
    mutationFn: ({ id, body }: { id?: string; body: Partial<ActivityInput> }) =>
      id ? learningApi.update(id, body) : learningApi.create(body as ActivityInput),
    invalidate: AFFECTED,
    success: "Learning activity saved",
    silentErrors: true,
  });
}
