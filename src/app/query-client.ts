/** React Query defaults: retry only transient GET failures, never mutations or 4xx. */
import { QueryClient } from "@tanstack/react-query";
import { isApiError } from "@/lib/errors";

const TRANSIENT = new Set(["NETWORK_ERROR", "TIMEOUT", "DATABASE_UNAVAILABLE"]);

export function shouldRetry(failureCount: number, error: unknown): boolean {
  if (failureCount >= 2) return false;
  if (!isApiError(error)) return false;
  return TRANSIENT.has(error.code) || error.status >= 500;
}

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        retry: shouldRetry,
        refetchOnWindowFocus: true,
        // Show cached data while offline instead of failing the query.
        networkMode: "offlineFirst",
      },
      mutations: { retry: false, networkMode: "online" },
    },
  });
}
