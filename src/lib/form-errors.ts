/** Maps backend validation details (`body.field`) onto React Hook Form fields. */
import type { FieldValues, Path, UseFormSetError } from "react-hook-form";
import { toast } from "sonner";
import { errorMessage, isApiError } from "@/lib/errors";

export function applyServerErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fields: readonly string[],
): void {
  if (!isApiError(error) || error.details.length === 0) {
    toast.error(errorMessage(error));
    return;
  }
  let mapped = false;
  for (const detail of error.details) {
    const name = detail.field.replace(/^body\./, "").split(".")[0] ?? "";
    if (fields.includes(name)) {
      setError(name as Path<T>, { type: "server", message: detail.message });
      mapped = true;
    }
  }
  if (!mapped) toast.error(errorMessage(error));
}

/** Optional text inputs: empty string means "not set" (null), never an empty value. */
export function emptyToNull(value: string | null | undefined): string | null {
  const trimmed = value?.trim() ?? "";
  return trimmed === "" ? null : trimmed;
}

export function numberOrNull(value: string | number | null | undefined): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}
