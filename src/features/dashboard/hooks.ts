import { useQuery } from "@tanstack/react-query";
import { dashboardApi } from "@/features/dashboard/api";
import { queryKeys } from "@/lib/query-keys";
import { hasValidSession, useAuthStore } from "@/store/auth-store";

export function useOverview() {
  const signedIn = useAuthStore(hasValidSession);
  return useQuery({
    queryKey: queryKeys.dashboard.overview(),
    queryFn: ({ signal }) => dashboardApi.overview(signal),
    enabled: signedIn,
  });
}

export function useActivity(page: number, pageSize = 10) {
  const params = { page, page_size: pageSize };
  return useQuery({
    queryKey: queryKeys.dashboard.activity(params),
    queryFn: ({ signal }) => dashboardApi.activity(params, signal),
  });
}

export function useHealth() {
  return useQuery({
    queryKey: queryKeys.dashboard.health(),
    queryFn: ({ signal }) => dashboardApi.health(signal),
    staleTime: 60_000,
  });
}
