import { useQuery } from "@tanstack/react-query";
import { careerProfileApi, type CareerProfileInput } from "@/features/career-profile/api";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { queryKeys } from "@/lib/query-keys";

export function useCareerProfile() {
  return useQuery({
    queryKey: queryKeys.careerProfile.detail(),
    queryFn: ({ signal }) => careerProfileApi.get(signal),
    staleTime: 5 * 60_000,
  });
}

export function useSnapshots(page: number, pageSize = 20) {
  const params = { page, page_size: pageSize };
  return useQuery({
    queryKey: queryKeys.careerProfile.snapshots(params),
    queryFn: ({ signal }) => careerProfileApi.snapshots(params, signal),
  });
}

export function useSaveCareerProfile() {
  return useApiMutation({
    mutationFn: (body: CareerProfileInput) => careerProfileApi.put(body),
    invalidate: [queryKeys.careerProfile.all, queryKeys.dashboard.all],
    success: (result) =>
      result.meta.snapshot_version
        ? `Profile saved (snapshot v${String(result.meta.snapshot_version)})`
        : "Profile saved — nothing changed",
    silentErrors: true,
  });
}
