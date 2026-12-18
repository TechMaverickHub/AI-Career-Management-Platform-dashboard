/**
 * The single HTTP client: base URL, bearer token, envelope unwrap and error mapping.
 * Feature api.ts files call apiGet/apiList/apiSend; nothing else touches axios.
 */
import axios, { AxiosError, type AxiosResponse } from "axios";
import { config } from "@/lib/config";
import { ApiError } from "@/lib/errors";
import { useAuthStore } from "@/store/auth-store";
import { useNetworkStore } from "@/store/network-store";
import type { ApiFailure, ApiSuccess, PageMeta, Paginated } from "@/types/envelope";

export const http = axios.create({
  baseURL: config.apiBaseUrl,
  timeout: 30_000,
  headers: { "Content-Type": "application/json" },
});

let onUnauthorized: () => void = () => undefined;

/** Registered by the app providers: clears the session and cache, then goes to login. */
export function setUnauthorizedHandler(handler: () => void): void {
  onUnauthorized = handler;
}

http.interceptors.request.use((request) => {
  // Only API-relative paths: a full URL could send the token to another host.
  if (request.url && /^([a-z][a-z0-9+.-]*:|\/\/)/i.test(request.url)) {
    throw new ApiError({
      code: "INVALID_URL",
      message: "Absolute URLs are not allowed",
      status: 0,
    });
  }
  const token = useAuthStore.getState().token;
  if (token) request.headers.set("Authorization", `Bearer ${token}`);
  return request;
});

function isFailure(body: unknown): body is ApiFailure {
  return typeof body === "object" && body !== null && (body as ApiFailure).success === false;
}

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (!(error instanceof AxiosError)) {
    return new ApiError({ code: "INTERNAL_ERROR", message: "Unexpected error", status: 0 });
  }
  if (!error.response) {
    const timedOut = error.code === "ECONNABORTED" || error.code === "ETIMEDOUT";
    return new ApiError({
      code: timedOut ? "TIMEOUT" : "NETWORK_ERROR",
      message: timedOut ? "Request timed out" : "Network error",
      status: 0,
    });
  }
  const { status, data, headers } = error.response;
  const requestId = (headers["x-request-id"] as string | undefined) ?? null;
  const retryAfterHeader = headers["retry-after"] as string | undefined;
  const retryAfter = retryAfterHeader ? Number(retryAfterHeader) : null;
  if (isFailure(data)) {
    return new ApiError({ ...data.error, status, requestId, retryAfter });
  }
  return new ApiError({ code: "INTERNAL_ERROR", message: `HTTP ${status}`, status, requestId });
}

http.interceptors.response.use(
  (response) => {
    useNetworkStore.getState().setApiReachable(true);
    return response;
  },
  (error: unknown) => {
    const apiError = toApiError(error);
    const reachable = apiError.code !== "NETWORK_ERROR" && apiError.code !== "TIMEOUT";
    if (!axios.isCancel(error)) useNetworkStore.getState().setApiReachable(reachable);
    if (apiError.code === "NOT_AUTHENTICATED") onUnauthorized();
    return Promise.reject(axios.isCancel(error) ? error : apiError);
  },
);

type Params = Record<string, string | number | boolean | null | undefined>;

function cleanParams(params?: Params): Params | undefined {
  if (!params) return undefined;
  return Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ""),
  );
}

function unwrap<T>(response: AxiosResponse<ApiSuccess<T>>): ApiSuccess<T> {
  return response.data;
}

export async function apiGet<T>(url: string, params?: Params, signal?: AbortSignal): Promise<T> {
  const response = await http.get<ApiSuccess<T>>(url, { params: cleanParams(params), signal });
  return unwrap(response).data;
}

export async function apiList<T>(
  url: string,
  params?: Params,
  signal?: AbortSignal,
): Promise<Paginated<T>> {
  const response = await http.get<ApiSuccess<T[]>>(url, { params: cleanParams(params), signal });
  const body = unwrap(response);
  return { items: body.data, meta: body.meta as unknown as PageMeta };
}

type Method = "post" | "put" | "patch" | "delete";

/** Mutations. Returns data and meta (some endpoints report e.g. `meta.duplicate`). */
export async function apiSendFull<T>(
  method: Method,
  url: string,
  body?: unknown,
): Promise<{ data: T; meta: Record<string, unknown> }> {
  const response = await http.request<ApiSuccess<T>>({ method, url, data: body });
  // 204 No Content has no envelope.
  if (response.status === 204 || !response.data) return { data: null as T, meta: {} };
  const envelope = unwrap(response);
  return { data: envelope.data, meta: envelope.meta ?? {} };
}

export async function apiSend<T>(method: Method, url: string, body?: unknown): Promise<T> {
  return (await apiSendFull<T>(method, url, body)).data;
}
