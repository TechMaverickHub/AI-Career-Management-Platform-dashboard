import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  recruitersApi,
  type InteractionInput,
  type RecruiterInput,
  type RecruiterListParams,
} from "@/features/recruiters/api";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { queryKeys } from "@/lib/query-keys";

export function useRecruiters(params: RecruiterListParams) {
  return useQuery({
    queryKey: queryKeys.recruiters.list({ ...params }),
    queryFn: ({ signal }) => recruitersApi.list(params, signal),
    placeholderData: keepPreviousData,
  });
}

export function useInteractions(recruiterId: string, page: number) {
  const params = { page, page_size: 20 };
  return useQuery({
    queryKey: queryKeys.recruiters.interactions(recruiterId, params),
    queryFn: ({ signal }) => recruitersApi.interactions(recruiterId, params, signal),
    enabled: Boolean(recruiterId),
    placeholderData: keepPreviousData,
  });
}

export function useSaveRecruiter() {
  return useApiMutation({
    mutationFn: ({ id, body }: { id?: string; body: RecruiterInput }) =>
      id ? recruitersApi.update(id, body) : recruitersApi.create(body),
    invalidate: [queryKeys.recruiters.all],
    success: "Recruiter saved",
    silentErrors: true,
  });
}

export function useAddInteraction(recruiterId: string) {
  return useApiMutation({
    mutationFn: (body: InteractionInput) => recruitersApi.addInteraction(recruiterId, body),
    invalidate: [queryKeys.recruiters.all, queryKeys.notifications.all],
    success: (i) =>
      i.extracted_actions.length
        ? `Logged — ${i.extracted_actions.length} action(s) to confirm`
        : "Interaction logged",
    silentErrors: true,
  });
}

export function useDecideActions(recruiterId: string) {
  return useApiMutation({
    mutationFn: ({
      interactionId,
      decision,
    }: {
      interactionId: string;
      decision: "confirm" | "dismiss";
    }) => recruitersApi.decideActions(recruiterId, interactionId, decision),
    invalidate: [queryKeys.recruiters.all, queryKeys.notifications.all],
    success: (i) =>
      i.confirmation_status === "confirmed" ? "Actions confirmed" : "Actions dismissed",
  });
}
