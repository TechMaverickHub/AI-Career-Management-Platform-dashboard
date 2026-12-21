import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http } from "msw";
import { beforeEach, describe, expect, it } from "vitest";
import { api, fail, ok } from "@/mocks/handlers";
import { fixtures as f } from "@/mocks/data";
import { renderApp, signIn } from "@/test/render";
import { server } from "@/test/server";

async function openEdit(user: ReturnType<typeof userEvent.setup>) {
  renderApp("/jobs/j-1");
  await user.click(await screen.findByRole("button", { name: /^edit$/i }));
  return screen.findByRole("dialog", { name: /edit job/i });
}

describe("job edit and delete", () => {
  beforeEach(() => signIn());

  it("sends only the changed fields and keeps the existing score", async () => {
    const bodies: unknown[] = [];
    server.use(
      http.patch(api("/jobs/:id"), async ({ request }) => {
        bodies.push(await request.json());
        return ok({ ...f.job, description: "Build APIs.", sources: [], latest_match: f.match });
      }),
    );
    const user = userEvent.setup();
    const dialog = await openEdit(user);
    const location = within(dialog).getByLabelText(/^location/i);
    await user.clear(location);
    await user.type(location, "Pune");
    await user.click(screen.getByRole("button", { name: /save changes/i }));

    await waitFor(() => expect(bodies).toEqual([{ location: "Pune" }]));
    expect(await screen.findByText(/existing score is kept/i)).toBeInTheDocument();
  });

  it("sends null to clear an optional field and never offers applied", async () => {
    const bodies: unknown[] = [];
    server.use(
      http.patch(api("/jobs/:id"), async ({ request }) => {
        bodies.push(await request.json());
        return ok({ ...f.job, description: "x", sources: [], latest_match: null });
      }),
    );
    const user = userEvent.setup();
    const dialog = await openEdit(user);
    expect(screen.queryByRole("option", { name: /^applied$/i })).not.toBeInTheDocument();
    await user.clear(within(dialog).getByLabelText(/^location/i));
    await user.click(screen.getByRole("button", { name: /save changes/i }));
    await waitFor(() => expect(bodies).toEqual([{ location: null }]));
  });

  it("shows a duplicate conflict on the form and stays open", async () => {
    server.use(
      http.patch(api("/jobs/:id"), () =>
        fail(409, "CONFLICT", "Another job has the same company, title and description", [
          { field: "body.title", message: "Duplicate of another job" },
        ]),
      ),
    );
    const user = userEvent.setup();
    const dialog = await openEdit(user);
    const title = within(dialog).getByLabelText(/^job title/i);
    await user.clear(title);
    await user.type(title, "Other");
    await user.click(screen.getByRole("button", { name: /save changes/i }));
    expect(await screen.findByText(/duplicate of another job/i)).toBeInTheDocument();
    expect(dialog).toBeInTheDocument();
  });

  it("names the effect before deleting, then returns to the list", async () => {
    let deleted = false;
    server.use(http.delete(api("/jobs/:id"), () => ((deleted = true), ok(null))));
    const user = userEvent.setup();
    renderApp("/jobs/j-1");
    await user.click(await screen.findByRole("button", { name: /^delete$/i }));
    expect(screen.getByText(/match scores are deleted permanently/i)).toBeInTheDocument();
    expect(deleted).toBe(false);
    await user.click(screen.getByRole("button", { name: /delete job/i }));
    await waitFor(() => expect(deleted).toBe(true));
    expect(await screen.findByRole("heading", { name: /^jobs$/i })).toBeInTheDocument();
  });

  it("keeps the job and shows the backend message when an application uses it", async () => {
    server.use(
      http.delete(api("/jobs/:id"), () =>
        fail(409, "CONFLICT", "Job has an application; delete the application first"),
      ),
    );
    const user = userEvent.setup();
    renderApp("/jobs/j-1");
    await user.click(await screen.findByRole("button", { name: /^delete$/i }));
    await user.click(screen.getByRole("button", { name: /delete job/i }));
    expect(await screen.findByText(/delete the application first/i)).toBeInTheDocument();
    expect(screen.getByRole("dialog", { name: /delete this job/i })).toBeInTheDocument();
  });
});
