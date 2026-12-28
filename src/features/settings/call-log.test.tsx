import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http } from "msw";
import { beforeEach, describe, expect, it } from "vitest";
import { api, list, ok } from "@/mocks/handlers";
import { fixtures as f } from "@/mocks/data";
import { renderApp, signIn } from "@/test/render";
import { server } from "@/test/server";

const call = {
  id: "c-1",
  created_at: "2026-12-28T10:00:00Z",
  provider: "groq",
  model: "openai/gpt-oss-20b",
  prompt_id: "resume_skills",
  prompt_version: "v1",
  attempt: 1,
  outcome: "rejected",
  latency_ms: 40,
  http_status: 400,
};

describe("AI call log", () => {
  beforeEach(() => signIn());

  it("switches logging on", async () => {
    const bodies: unknown[] = [];
    server.use(
      http.patch(api("/settings"), async ({ request }) => {
        bodies.push(await request.json());
        return ok(f.settings);
      }),
    );
    const user = userEvent.setup();
    renderApp("/settings?tab=ai");

    const toggle = await screen.findByRole("checkbox", { name: /log ai requests/i });
    await waitFor(() => expect(toggle).toBeEnabled());
    await user.click(toggle);

    await waitFor(() => expect(bodies).toEqual([{ call_log_enabled: true }]));
  });

  it("shows the request, reply and error of a logged call", async () => {
    server.use(
      http.get(api("/dashboard/llm-calls"), () => list([call])),
      http.get(api("/dashboard/llm-calls/c-1"), () =>
        ok({
          ...call,
          schema_name: "ResumeSkills",
          system_text: "Reply in JSON.",
          user_text: "My resume",
          response_body: '{"error":"bad model"}',
          error_detail: "groq rejected the request (400).",
        }),
      ),
    );
    const user = userEvent.setup();
    renderApp("/settings?tab=ai");

    await user.click((await screen.findAllByRole("button", { name: "View" }))[0]!);

    const drawer = await screen.findByRole("dialog", { name: "AI call" });
    expect(await within(drawer).findByText("My resume")).toBeInTheDocument();
    expect(within(drawer).getByText(/"error": "bad model"/)).toBeInTheDocument();
    expect(within(drawer).getByText(/rejected the request/)).toBeInTheDocument();
  });
});
