import { describe, expect, it } from "vitest";
import { shouldRetry } from "@/app/query-client";
import { ApiError, errorDetail, errorMessage } from "@/lib/errors";
import { formatDate, formatExperienceRange, formatSalaryRange, humanize } from "@/lib/formatters";
import { emptyToNull, numberOrNull } from "@/lib/form-errors";
import { safeExternalUrl, safeNextPath } from "@/lib/utils";

const err = (
  code: string,
  status = 400,
  extra: Partial<ConstructorParameters<typeof ApiError>[0]> = {},
) => new ApiError({ code, message: `backend ${code}`, status, ...extra });

describe("safeNextPath", () => {
  it.each([
    [null, "/"],
    ["/jobs?q=x", "/jobs?q=x"],
    ["//evil.example", "/"],
    ["/\\evil.example", "/"],
    ["https://evil.example", "/"],
    ["jobs", "/"],
  ])("%s → %s", (input, expected) => expect(safeNextPath(input)).toBe(expected));
});

describe("safeExternalUrl", () => {
  it("allows http(s) only", () => {
    expect(safeExternalUrl("https://example.com/a")).toBe("https://example.com/a");
    expect(safeExternalUrl("javascript:alert(1)")).toBeNull();
    expect(safeExternalUrl("data:text/html,x")).toBeNull();
    expect(safeExternalUrl("not a url")).toBeNull();
    expect(safeExternalUrl(null)).toBeNull();
  });
});

describe("errorMessage", () => {
  it("maps known codes to friendly copy", () => {
    expect(errorMessage(err("INVALID_CREDENTIALS", 401))).toBe("Incorrect username or password.");
    expect(errorMessage(err("NETWORK_ERROR", 0))).toMatch(/Cannot reach the backend/);
  });
  it("keeps the backend message for unknown codes", () => {
    expect(errorMessage(err("SOMETHING_NEW"))).toBe("backend SOMETHING_NEW");
  });
  it("reports rate-limit wait in minutes", () => {
    expect(errorMessage(err("RATE_LIMITED", 429, { retryAfter: 600 }))).toBe(
      "Too many attempts. Try again in 10 min.",
    );
  });
  it("adds the conflict detail", () => {
    const e = err("CONFLICT", 409, {
      details: [{ field: "status", message: "Invalid transition" }],
    });
    expect(errorMessage(e)).toBe("backend CONFLICT (Invalid transition)");
  });
  it("handles non-API errors", () => {
    expect(errorMessage(new Error("x"))).toBe("Something went wrong.");
  });
  it("reads a detail field", () => {
    expect(
      errorDetail(
        err("PROVIDER_UNAVAILABLE", 503, { details: [{ field: "run_id", message: "run-9" }] }),
        "run_id",
      ),
    ).toBe("run-9");
  });
});

describe("shouldRetry", () => {
  it("retries transient and 5xx errors at most twice", () => {
    expect(shouldRetry(0, err("NETWORK_ERROR", 0))).toBe(true);
    expect(shouldRetry(0, err("INTERNAL_ERROR", 500))).toBe(true);
    expect(shouldRetry(2, err("NETWORK_ERROR", 0))).toBe(false);
  });
  it("never retries 4xx", () => {
    expect(shouldRetry(0, err("VALIDATION_ERROR", 422))).toBe(false);
    expect(shouldRetry(0, err("NOT_FOUND", 404))).toBe(false);
  });
});

describe("formatters", () => {
  it("keeps date-only values on their calendar day", () => {
    expect(formatDate("2026-12-18")).toBe("18 Dec 2026");
    expect(formatDate(null)).toBe("—");
  });
  it("formats ranges", () => {
    expect(formatSalaryRange(null, null, null)).toBe("Not disclosed");
    expect(formatExperienceRange(3, 6)).toBe("3–6 yrs");
    expect(formatExperienceRange(3, null)).toBe("3+ yrs");
  });
  it("humanizes enum values", () => {
    expect(humanize("ready_for_review")).toBe("Ready for review");
    expect(humanize(undefined)).toBe("—");
  });
  it("normalises optional inputs", () => {
    expect(emptyToNull("  ")).toBeNull();
    expect(emptyToNull(" a ")).toBe("a");
    expect(numberOrNull("")).toBeNull();
    expect(numberOrNull("4.5")).toBe(4.5);
    expect(numberOrNull("abc")).toBeNull();
  });
});
