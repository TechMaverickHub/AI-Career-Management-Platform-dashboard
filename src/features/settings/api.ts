/** settings, provider status and Telegram endpoints. Keys are never returned or sent. */
import { apiGet, apiSend } from "@/lib/api-client";

export interface AppSettings {
  llm: {
    primary_provider: "groq" | "ollama";
    fallback_enabled: boolean;
    models: { groq: string; ollama: string };
  };
  environment: {
    log_level: string;
    jwt_expires_minutes: number;
    cors_allowed_origins: string[];
    llm_timeout_seconds: number;
    groq_api_key_set: boolean;
  };
  updated_at: string;
}

export interface SettingsPatch {
  primary_provider?: "groq" | "ollama";
  fallback_enabled?: boolean;
  models?: { groq?: string; ollama?: string };
}

export interface ProviderStatus {
  name: string;
  role: "primary" | "fallback" | "disabled";
  model: string;
  configured: boolean;
  status: "ok" | "unreachable" | "unauthorized" | "not_configured" | "error";
  model_available: boolean | null;
  latency_ms: number | null;
  checked_at: string;
}

export interface TelegramStatus {
  configured: boolean;
  last_polled_at: string | null;
  last_delivered_at: string | null;
}

export const settingsApi = {
  get: (signal?: AbortSignal) => apiGet<AppSettings>("/settings", undefined, signal),
  update: (body: SettingsPatch) => apiSend<AppSettings>("patch", "/settings", body),
  /** Live: calls each provider. Only on demand. */
  providers: (signal?: AbortSignal) =>
    apiGet<ProviderStatus[]>("/settings/providers", undefined, signal),
  telegram: (signal?: AbortSignal) => apiGet<TelegramStatus>("/telegram/status", undefined, signal),
  telegramDeliver: () =>
    apiSend<{ sent: boolean; notifications: number }>("post", "/telegram/deliver"),
  telegramPoll: () =>
    apiSend<{ received: number; accepted: number; ignored: number }>("post", "/telegram/poll"),
};
