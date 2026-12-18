import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  applicationsApi,
  type ApplicationCreate,
  type ApplicationListParams,
  type ApplicationPatch,
} from "@/features/applications/api";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { queryKeys } from "@/lib/query-keys";

// Sent statuses move the linked job to `applied`, so jobs are affected too.
const AFFECTED = [
  queryKeys.applications.all,
  queryKeys.jobs.all,
  queryKeys.dashboard.all,
  queryKeys.interviews.all,
];

export function useApplications(params: ApplicationListParams) {
  return useQuery({
    queryKey: queryKeys.applications.list({ ...params }),
    queryFn: ({ signal }) => applicationsApi.list(params, signal),
    placeholderData: keepPreviousData,
  });
}

export function useApplication(id: string) {
  return useQuery({
    queryKey: queryKeys.applications.detail(id),
    queryFn: ({ signal }) => applicationsApi.detail(id, signal),
  });
}

export function useCreateApplication() {
  return useApiMutation({
    mutationFn: (body: ApplicationCreate) => applicationsApi.create(body),
    invalidate: AFFECTED,
    success: "Application added",
  });
}

/** Not optimistic: the backend may refuse a status move (409). */
export function useUpdateApplication() {
  return useApiMutation({
    mutationFn: ({ id, body }: { id: string; body: ApplicationPatch }) =>
      applicationsApi.update(id, body),
    invalidate: AFFECTED,
    success: "Application updated",
    silentErrors: true,
  });
}

export function useDeleteApplication() {
  return useApiMutation({
    mutationFn: (id: string) => applicationsApi.remove(id),
    invalidate: AFFECTED,
    success: "Application deleted",
  });
}
