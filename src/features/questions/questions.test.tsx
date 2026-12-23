import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http } from "msw";
import { beforeEach, describe, expect, it } from "vitest";
import { fixtures as f } from "@/mocks/data";
import { api, fail, list, ok } from "@/mocks/handlers";
import { renderApp, signIn } from "@/test/render";
import { server } from "@/test/server";

/** A due list that shrinks as cards are reviewed. */
function dueCards(...texts: string[]) {
  const due = texts.map((question, i) => ({ ...f.question, id: `q-${i}`, question }));
  server.use(
    http.get(api("/questions"), () =>
      ok(due.slice(0, 1), { page: 1, page_size: 1, total: due.length }),
    ),
  );
  return due;
}

describe("revision", () => {
  beforeEach(signIn);

  it("hides the answer until asked, then moves to the next card and finishes", async () => {
    const due = dueCards("First card", "Second card");
    const results: unknown[] = [];
    server.use(
      http.post(api("/questions/:id/review"), async ({ request }) => {
        results.push(await request.json());
        due.shift();
        return ok(f.question);
      }),
    );
    const user = userEvent.setup();
    renderApp("/questions");

    expect(await screen.findByText("First card")).toBeInTheDocument();
    expect(screen.queryByText("Use an idempotency key.")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Show answer" }));
    expect(screen.getByText("Use an idempotency key.")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "I knew it" }));
    expect(await screen.findByText("Second card")).toBeInTheDocument();
    expect(screen.queryByText("Use an idempotency key.")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "I forgot" }));

    expect(await screen.findByText("Done for today")).toBeInTheDocument();
    expect(results).toEqual([{ result: "knew" }, { result: "forgot" }]);
  });

  it("skips a card that was already reviewed (409)", async () => {
    const due = dueCards("First card", "Second card");
    server.use(
      http.post(api("/questions/:id/review"), () => {
        due.shift();
        return fail(409, "CONFLICT", "Not due yet");
      }),
    );
    const user = userEvent.setup();
    renderApp("/questions");
    await user.click(await screen.findByRole("button", { name: "I knew it" }));
    expect(await screen.findByText("Second card")).toBeInTheDocument();
    expect(screen.queryByText("Not due yet")).not.toBeInTheDocument();
  });
});

describe("question bank", () => {
  beforeEach(signIn);

  it("sends only changed fields when editing and clears with null", async () => {
    let patch: unknown;
    server.use(
      http.patch(api("/questions/:id"), async ({ request }) => {
        patch = await request.json();
        return ok(f.question);
      }),
    );
    const user = userEvent.setup();
    renderApp("/questions?view=all");
    const [edit] = await screen.findAllByRole("button", { name: /^Edit How do you/ });
    await user.click(edit!); // table and mobile cards both render in jsdom
    await user.clear(await screen.findByLabelText("Answer"));
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(patch).toEqual({ answer: null }));
  });

  it("deletes only after confirmation", async () => {
    let deleted = 0;
    server.use(
      http.delete(api("/questions/:id"), () => {
        deleted += 1;
        return ok(null);
      }),
    );
    const user = userEvent.setup();
    renderApp("/questions?view=all");
    const [remove] = await screen.findAllByRole("button", { name: /^Delete How do you/ });
    await user.click(remove!); // first of the table and mobile copies
    const dialog = await screen.findByRole("dialog");
    expect(deleted).toBe(0);
    await user.click(within(dialog).getByRole("button", { name: "Delete question" }));
    await waitFor(() => expect(deleted).toBe(1));
  });

  it("notes an interview question with the interview preselected", async () => {
    let body: unknown;
    server.use(
      http.get(api("/questions"), () => list([])),
      http.post(api("/questions"), async ({ request }) => {
        body = await request.json();
        return ok(f.question, {}, 201);
      }),
    );
    const user = userEvent.setup();
    renderApp(`/interviews/${f.interview.id}`);
    await user.click(await screen.findByRole("button", { name: /note a question/i }));
    await user.type(await screen.findByLabelText("Question"), "Why this role?");
    await user.click(screen.getByRole("button", { name: "Add question" }));
    await waitFor(() =>
      expect(body).toMatchObject({ question: "Why this role?", interview_id: f.interview.id }),
    );
  });
});
