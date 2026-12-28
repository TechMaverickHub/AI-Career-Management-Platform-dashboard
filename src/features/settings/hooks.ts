import { useQuery } from "@tanstack/react-query";
import { authApi } from "@/features/auth/api";
import { settingsApi, type LlmCallParams, type SettingsPatch } from "@/features/settings/api";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { queryKeys } from "@/lib/query-keys";

export function useSettings() {
  return useQuery({
    queryKey: queryKeys.settings.detail(),
    queryFn: ({ signal }) => settingsApi.get(signal),
    staleTime: 5 * 60_000,
  });
}

/** Provider checks hit the network; run only when the user asks (refetch). */
export function useProviderStatus() {
  return useQuery({
    queryKey: queryKeys.settings.providers(),
    queryFn: ({ signal }) => settingsApi.providers(signal),
    enabled: false,
    staleTime: 0,
    retry: false,
  });
}

/** The list is read from the provider, so keep it a while and do not hammer a dead one. */
export function useProviderModels(name: string) {
  return useQuery({
    queryKey: queryKeys.settings.models(name),
    queryFn: ({ signal }) => settingsApi.models(name, signal),
    staleTime: 5 * 60_000,
    retry: false,
  });
}

export function useTelegramStatus() {
  return useQuery({
    queryKey: queryKeys.settings.telegram(),
    queryFn: ({ signal }) => settingsApi.telegram(signal),
  });
}

export function useUpdateSettings() {
  return useApiMutation({
    mutationFn: (body: SettingsPatch) => settingsApi.update(body),
    invalidate: [queryKeys.settings.all, queryKeys.dashboard.health()],
    success: "AI settings saved",
    silentErrors: true,
  });
}

export function useTelegramActions() {
  const invalidate = [
    queryKeys.settings.telegram(),
    queryKeys.notifications.all,
    queryKeys.optimizer.all,
  ];
  return {
    deliver: useApiMutation({
      mutationFn: settingsApi.telegramDeliver,
      invalidate,
      success: (r) =>
        r.sent ? `Sent a digest of ${r.notifications} reminder(s)` : "Nothing new to send",
    }),
    poll: useApiMutation({
      mutationFn: settingsApi.telegramPoll,
      invalidate,
      success: (r) => `${r.received} received, ${r.accepted} accepted, ${r.ignored} ignored`,
    }),
  };
}

/** Changing the password revokes every token, so the caller ends the session afterwards. */
export function useChangePassword() {
  return useApiMutation({
    mutationFn: authApi.changePassword,
    success: "Password changed — sign in again",
    silentErrors: true,
  });
}

/** New calls happen elsewhere in the app, so always read the log again when it is shown. */
export function useLlmCalls(params: LlmCallParams) {
  return useQuery({
    queryKey: queryKeys.settings.calls(params),
    queryFn: ({ signal }) => settingsApi.calls(params, signal),
    staleTime: 0,
  });
}

export function useLlmCall(id: string) {
  return useQuery({
    queryKey: queryKeys.settings.call(id),
    queryFn: ({ signal }) => settingsApi.call(id, signal),
  });
}

export function useClearLlmCalls() {
  return useApiMutation({
    mutationFn: settingsApi.clearCalls,
    invalidate: [queryKeys.settings.callsAll()],
    success: (r) => `Cleared ${r.deleted} logged call(s)`,
  });
}
