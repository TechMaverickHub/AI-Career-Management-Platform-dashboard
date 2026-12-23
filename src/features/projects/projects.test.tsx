import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fixtures as f } from "@/mocks/data";
import { api, fail, ok } from "@/mocks/handlers";
import { renderApp, signIn } from "@/test/render";
import { server } from "@/test/server";

const convert = vi.hoisted(() => vi.fn());
vi.mock("@/lib/resume/resume-to-markdown", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/resume/resume-to-markdown")>()),
  resumeToMarkdown: convert,
}));

const file = new File(["x"], "resume.pdf", { type: "application/pdf" });

describe("projects", () => {
  beforeEach(() => {
    signIn();
    convert.mockResolvedValue("# Jane\n## Projects\nBilling service");
  });

  it("imports only the selected, edited proposals and reports an existing one", async () => {
    const posted: { name: string }[] = [];
    server.use(
      http.post(api("/projects"), async ({ request }) => {
        const body = (await request.json()) as { name: string };
        posted.push(body);
        return fail(409, "CONFLICT", "Name already used");
      }),
    );
    const user = userEvent.setup();
    renderApp("/projects");
    await user.click(await screen.findByRole("button", { name: /import from resume/i }));
    await user.upload(await screen.findByLabelText(/resume file/i), file);
    expect(await screen.findByText(/not saved yet/i)).toBeInTheDocument();
    expect(posted).toHaveLength(0);

    await user.click(screen.getByRole("checkbox", { name: "Search revamp" }));
    await user.click(screen.getByRole("button", { name: "Edit proposal Billing service" }));
    await user.type(screen.getByLabelText("Role"), "Owner");
    await user.click(screen.getByRole("button", { name: "Apply changes" }));
    await user.click(await screen.findByRole("button", { name: "Save 1 project" }));

    expect(await screen.findByText(/Already added: Billing service/)).toBeInTheDocument();
    expect(posted).toHaveLength(1);
    expect(posted[0]).toMatchObject({ name: "Billing service", role: "Owner" });
  });

  it("saves generated questions only when picked, without the hint", async () => {
    const posted: unknown[] = [];
    server.use(
      http.post(api("/questions"), async ({ request }) => {
        posted.push(await request.json());
        return ok(f.question, {}, 201);
      }),
    );
    const user = userEvent.setup();
    renderApp("/projects/pr-1");
    await user.click(await screen.findByRole("button", { name: "Generate questions" }));
    const pick = await screen.findByRole("checkbox", { name: "Why PostgreSQL?" });
    expect(pick).not.toBeChecked();
    expect(screen.getByRole("button", { name: "Save selected (0)" })).toBeDisabled();
    expect(posted).toHaveLength(0);

    await user.click(pick);
    await user.click(screen.getByRole("button", { name: "Save selected (1)" }));
    expect(await screen.findByText("Saved 1.")).toBeInTheDocument();
    expect(posted).toEqual([{ question: "Why PostgreSQL?", project_id: "pr-1" }]);
    expect(screen.queryByRole("checkbox", { name: "Why PostgreSQL?" })).not.toBeInTheDocument();
  });

  it("disables generation for a project with no description or tech stack", async () => {
    server.use(
      http.get(api("/projects/:id"), () => ok({ ...f.project, description: null, tech_stack: [] })),
    );
    renderApp("/projects/pr-1");
    expect(await screen.findByRole("button", { name: "Generate questions" })).toBeDisabled();
    expect(screen.getByText(/add a description or a tech stack/i)).toBeInTheDocument();
  });

  it("states that questions are kept before deleting", async () => {
    let deleted = 0;
    server.use(
      http.delete(api("/projects/:id"), () => {
        deleted += 1;
        return ok(null);
      }),
    );
    const user = userEvent.setup();
    const { router } = renderApp("/projects/pr-1");
    await user.click(await screen.findByRole("button", { name: "Delete" }));
    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveTextContent(/questions are kept/i);
    expect(deleted).toBe(0);
    await user.click(within(dialog).getByRole("button", { name: "Delete project" }));
    await waitFor(() => expect(router.state.location.pathname).toBe("/projects"));
    expect(deleted).toBe(1);
  });
});
