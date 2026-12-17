import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { STATUS_MAPS, StatusBadge, statusLabel } from "@/components/common/StatusBadge";
import { APPLICATION_STATUSES, RECOMMENDATION_STATUSES, UPDATE_STATUSES } from "@/lib/constants";

describe("StatusBadge", () => {
  it("has a label for every backend status", () => {
    for (const s of APPLICATION_STATUSES) expect(STATUS_MAPS.application[s]).toBeDefined();
    for (const s of RECOMMENDATION_STATUSES) expect(STATUS_MAPS.recommendation[s]).toBeDefined();
    for (const s of UPDATE_STATUSES) expect(STATUS_MAPS.update[s]).toBeDefined();
  });

  it("never presents an approved update as done", () => {
    expect(statusLabel("update", "approved")).not.toMatch(/done|complete|verified/i);
    expect(statusLabel("update", "user_saved")).not.toMatch(/^verified$/i);
    expect(statusLabel("update", "verified")).toBe("Verified");
  });

  it("renders unknown values readably", () => {
    render(<StatusBadge domain="application" value="brand_new_state" />);
    expect(screen.getByText("Brand new state")).toBeInTheDocument();
  });
});
