/** ApiError: the one error type the UI sees, and the copy for each error code. */
import type { ErrorDetail } from "@/types/envelope";

export class ApiError extends Error {
  readonly code: string;
  readonly status: number;
  readonly details: ErrorDetail[];
  readonly requestId: string | null;
  readonly retryAfter: number | null;

  constructor(init: {
    code: string;
    message: string;
    status: number;
    details?: ErrorDetail[];
    requestId?: string | null;
    retryAfter?: number | null;
  }) {
    super(init.message);
    this.name = "ApiError";
    this.code = init.code;
    this.status = init.status;
    this.details = init.details ?? [];
    this.requestId = init.requestId ?? null;
    this.retryAfter = init.retryAfter ?? null;
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

const COPY: Record<string, string> = {
  NETWORK_ERROR: "Cannot reach the backend. Check that the API is running.",
  TIMEOUT: "The request timed out. Try again.",
  NOT_AUTHENTICATED: "Your session has expired. Sign in again.",
  INVALID_CREDENTIALS: "Incorrect username or password.",
  FORBIDDEN: "This action is not permitted.",
  NOT_FOUND: "This item no longer exists.",
  DATABASE_UNAVAILABLE: "The database is unavailable.",
  DATABASE_ERROR: "A database error occurred.",
  INTERNAL_ERROR: "Something went wrong on the server.",
  PROVIDER_UNAVAILABLE: "The AI provider is unavailable. Nothing was changed.",
  PROVIDER_QUOTA_EXCEEDED: "The AI provider's free quota is used up. Try again later.",
  INTEGRATION_ERROR: "An external service failed.",
};

/** Human-readable message; codes whose backend message is specific keep that message. */
export function errorMessage(error: unknown): string {
  if (!isApiError(error)) return "Something went wrong.";
  if (error.code === "RATE_LIMITED") {
    return error.retryAfter
      ? `Too many attempts. Try again in ${Math.ceil(error.retryAfter / 60)} min.`
      : "Too many attempts. Try again later.";
  }
  if (error.code === "CONFLICT" || error.code === "APPROVAL_REQUIRED") {
    return error.details[0]?.message
      ? `${error.message} (${error.details[0].message})`
      : error.message;
  }
  return COPY[error.code] ?? error.message;
}

/** The detail value for a field, e.g. `run_id` or `recommendation_id`. */
export function errorDetail(error: unknown, field: string): string | null {
  if (!isApiError(error)) return null;
  return error.details.find((d) => d.field === field)?.message ?? null;
}
