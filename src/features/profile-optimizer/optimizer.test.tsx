import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http as mswHttp } from "msw";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { createQueryClient } from "@/app/query-client";
import type { Recommendation } from "@/features/profile-optimizer/api";
import { RecommendationCard } from "@/features/profile-optimizer/components/RecommendationCard";
import { UpdateProgress, UpdateQueue } from "@/features/profile-optimizer/components/UpdateQueue";
import { fixtures } from "@/mocks/data";
import { config } from "@/lib/config";
import { api, list, ok } from "@/mocks/handlers";
import { server } from "@/test/server";

function wrap(ui: ReactNode) {
  return render(
    <QueryClientProvider client={createQueryClient()}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>,
  );
}

const rec: Recommendation = fixtures.recommendation;

describe("RecommendationCard", () => {
  it("approves only after a confirmation that names the effect", async () => {
    const user = userEvent.setup();
    let approved = 0;
    server.use(
      mswHttp.post(api("/profile-optimizer/recommendations/:id/approve"), () => {
        approved += 1;
        return ok({ ...rec, status: "approved", decisions: [], update: null });
      }),
    );
    wrap(<RecommendationCard rec={rec} onOpen={() => undefined} />);

    await user.click(screen.getByRole("button", { name: "Approve…" }));
    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveTextContent(/nothing is saved until you click Save on Naukri yourself/);
    expect(approved).toBe(0);

    await user.click(screen.getByRole("button", { name: "Approve" }));
    await waitFor(() => expect(approved).toBe(1));
  });

  it("does not call the API when the confirmation is cancelled", async () => {
    const user = userEvent.setup();
    let calls = 0;
    server.use(
      mswHttp.post(api("/profile-optimizer/recommendations/:id/reject"), () => {
        calls += 1;
        return ok(rec);
      }),
    );
    wrap(<RecommendationCard rec={rec} onOpen={() => undefined} />);
    await user.click(screen.getByRole("button", { name: "Reject…" }));
    await user.click(await screen.findByRole("button", { name: "Cancel" }));
    expect(calls).toBe(0);
  });

  it("shows confidence and pending status, and no actions once decided", () => {
    const { rerender } = wrap(<RecommendationCard rec={rec} onOpen={() => undefined} />);
    expect(screen.getByText("Confidence 75%")).toBeInTheDocument();
    rerender(
      <QueryClientProvider client={createQueryClient()}>
        <MemoryRouter>
          <RecommendationCard rec={{ ...rec, status: "approved" }} onOpen={() => undefined} />
        </MemoryRouter>
      </QueryClientProvider>,
    );
    expect(screen.queryByRole("button", { name: "Approve…" })).not.toBeInTheDocument();
  });
});

describe("UpdateProgress", () => {
  it("marks approved as the first step, not complete", () => {
    render(<UpdateProgress status="approved" />);
    expect(screen.getByText("Approved")).toHaveAttribute("aria-current", "step");
    expect(screen.getByText("Verified")).not.toHaveAttribute("aria-current");
  });

  it("marks verified only when the backend says verified", () => {
    render(<UpdateProgress status="user_saved" />);
    expect(screen.getByText("Saved by you")).toHaveAttribute("aria-current", "step");
  });
});

describe("UpdateQueue helper guide", () => {
  const queue = (status: string) =>
    server.use(
      mswHttp.get(api("/profile-optimizer/updates"), () => list([{ ...fixtures.update, status }])),
    );

  it("shows how to run the helper against this API while an update is waiting", async () => {
    queue("queued");
    wrap(<UpdateQueue />);

    const command = await screen.findByText(/python -m helper --api-url/);
    expect(command).toHaveTextContent(new URL(config.apiBaseUrl).origin);
    expect(command).not.toHaveTextContent("/api/v1");
  });

  it("hides the guide once nothing is left to apply", async () => {
    queue("verified");
    wrap(<UpdateQueue />);

    await screen.findByText(fixtures.update.approved_content);
    expect(screen.queryByText(/python -m helper/)).not.toBeInTheDocument();
  });

  it("copies the approved text for pasting into Naukri", async () => {
    const user = userEvent.setup();
    queue("queued");
    wrap(<UpdateQueue />);

    await user.click(await screen.findByRole("button", { name: "Copy text" }));

    expect(await navigator.clipboard.readText()).toBe(fixtures.update.approved_content);
    expect(screen.getByRole("button", { name: "Copied" })).toBeInTheDocument();
  });
});
