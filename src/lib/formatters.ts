/** Display formatting for dates, money and numbers. The API sends ISO UTC timestamps. */
import { format, formatDistanceToNowStrict, isValid, parseISO } from "date-fns";

function toDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const date = parseISO(value);
  return isValid(date) ? date : null;
}

export function formatDateTime(value: string | null | undefined): string {
  const date = toDate(value);
  return date ? format(date, "d MMM yyyy, HH:mm") : "—";
}

/** Date-only values (e.g. `next_follow_up`) are calendar dates: never shift by time zone. */
export function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
  const date = dateOnly ? parseISO(`${value}T00:00:00`) : toDate(value);
  return date && isValid(date) ? format(date, "d MMM yyyy") : "—";
}

export function formatRelative(value: string | null | undefined): string {
  const date = toDate(value);
  return date ? formatDistanceToNowStrict(date, { addSuffix: true }) : "—";
}

const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

export function formatCurrency(value: number | null | undefined): string {
  return value === null || value === undefined ? "—" : inr.format(value);
}

export function formatSalaryRange(
  min: number | null | undefined,
  max: number | null | undefined,
  type: "annual" | "monthly" | null | undefined,
): string {
  if (min == null && max == null) return "Not disclosed";
  const unit = type === "monthly" ? "/month" : "/year";
  if (min != null && max != null && min !== max) {
    return `${formatCurrency(min)} – ${formatCurrency(max)}${unit}`;
  }
  return `${formatCurrency(min ?? max)}${unit}`;
}

export function formatExperienceRange(
  min: number | null | undefined,
  max: number | null | undefined,
): string {
  if (min == null && max == null) return "—";
  if (min != null && max != null) return `${min}–${max} yrs`;
  return min != null ? `${min}+ yrs` : `up to ${max} yrs`;
}

export function formatNumber(value: number | null | undefined): string {
  return value === null || value === undefined ? "—" : value.toLocaleString("en-IN");
}

/** `snake_case` enum value to a readable label, for values without a dedicated map. */
export function humanize(value: string | null | undefined): string {
  if (!value) return "—";
  const text = value.replace(/[_.-]+/g, " ").trim();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** For <input type="datetime-local">: ISO UTC → local "yyyy-MM-ddTHH:mm" and back. */
export function toLocalInput(value: string | null | undefined): string {
  const date = toDate(value);
  return date ? format(date, "yyyy-MM-dd'T'HH:mm") : "";
}

export function fromLocalInput(value: string): string | null {
  if (!value) return null;
  const date = new Date(value);
  return isValid(date) ? date.toISOString() : null;
}
