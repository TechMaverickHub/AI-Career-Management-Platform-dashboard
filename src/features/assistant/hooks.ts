import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { assistantApi } from "@/features/assistant/api";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { queryKeys } from "@/lib/query-keys";

export function useConversations(page: number) {
  const params = { page, page_size: 30 };
  return useQuery({
    queryKey: queryKeys.assistant.conversations(params),
    queryFn: ({ signal }) => assistantApi.conversations(params, signal),
    placeholderData: keepPreviousData,
  });
}

export function useConversation(id: string | null) {
  return useQuery({
    queryKey: queryKeys.assistant.conversation(id ?? ""),
    queryFn: ({ signal }) => assistantApi.conversation(id ?? "", signal),
    enabled: Boolean(id),
  });
}

export function useRun(id: string | null) {
  return useQuery({
    queryKey: queryKeys.assistant.run(id ?? ""),
    queryFn: ({ signal }) => assistantApi.run(id ?? "", signal),
    enabled: Boolean(id),
    refetchInterval: (q) => (q.state.data?.status === "running" ? 2000 : false),
  });
}

/** A chat can propose memories (approval drafts), so optimizer queries are refreshed too. */
export function useSendMessage() {
  return useApiMutation({
    mutationFn: assistantApi.chat,
    invalidate: [queryKeys.assistant.all, queryKeys.optimizer.all],
    silentErrors: true,
  });
}

export function useMemory(params: {
  page: number;
  page_size: number;
  status?: string;
  kind?: string;
}) {
  return useQuery({
    queryKey: queryKeys.assistant.memory({ ...params }),
    queryFn: ({ signal }) => assistantApi.memory(params, signal),
    placeholderData: keepPreviousData,
  });
}

/** A content or kind change returns 409 APPROVAL_REQUIRED with a draft to approve. */
export function useUpdateMemory() {
  return useApiMutation({
    mutationFn: ({
      id,
      body,
    }: {
      id: string;
      body: Parameters<typeof assistantApi.updateMemory>[1];
    }) => assistantApi.updateMemory(id, body),
    invalidate: [queryKeys.assistant.all, queryKeys.optimizer.all],
    success: "Memory updated",
    silentErrors: true,
  });
}
