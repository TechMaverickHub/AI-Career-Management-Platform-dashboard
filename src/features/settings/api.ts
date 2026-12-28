/** settings, provider status and Telegram endpoints. Keys are never returned or sent. */
import { apiGet, apiList, apiSend } from "@/lib/api-client";
import type { Schema } from "@/types/api";

/** `llm.models` is keyed by provider name; read entries with a fallback. */
export type AppSettings = Schema<"SettingsResponse">;
export type SettingsPatch = Schema<"SettingsUpdate">;
export type ProviderStatus = Schema<"ProviderStatusResponse">;
export type TelegramStatus = Schema<"TelegramStatusResponse">;
export type LlmCall = Schema<"LLMCallSummary">;
export type LlmCallDetail = Schema<"LLMCallDetail">;
export type LlmCallParams = { page: number; page_size: number; failed_only: boolean };

export const settingsApi = {
  get: (signal?: AbortSignal) => apiGet<AppSettings>("/settings", undefined, signal),
  update: (body: SettingsPatch) => apiSend<AppSettings>("patch", "/settings", body),
  /** Live: calls each provider. Only on demand. */
  providers: (signal?: AbortSignal) =>
    apiGet<ProviderStatus[]>("/settings/providers", undefined, signal),
  models: (name: string, signal?: AbortSignal) =>
    apiGet<Schema<"ProviderModelsResponse">>(
      `/settings/providers/${name}/models`,
      undefined,
      signal,
    ),
  calls: (params: LlmCallParams, signal?: AbortSignal) =>
    apiList<LlmCall>("/dashboard/llm-calls", params, signal),
  call: (id: string, signal?: AbortSignal) =>
    apiGet<LlmCallDetail>(`/dashboard/llm-calls/${id}`, undefined, signal),
  clearCalls: () => apiSend<Schema<"LLMCallsCleared">>("delete", "/dashboard/llm-calls"),
  telegram: (signal?: AbortSignal) => apiGet<TelegramStatus>("/telegram/status", undefined, signal),
  telegramDeliver: () => apiSend<Schema<"DeliveryResponse">>("post", "/telegram/deliver"),
  telegramPoll: () => apiSend<Schema<"PollResponse">>("post", "/telegram/poll"),
};
