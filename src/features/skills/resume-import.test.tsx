import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ResumeFileError } from "@/features/skills/resume/resume-to-markdown";
import { api, fail, ok } from "@/mocks/handlers";
import { renderApp, signIn } from "@/test/render";
import { server } from "@/test/server";

const convert = vi.hoisted(() => vi.fn());
vi.mock("@/features/skills/resume/resume-to-markdown", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/skills/resume/resume-to-markdown")>()),
  resumeToMarkdown: convert,
}));

const file = new File(["x"], "resume.pdf", { type: "application/pdf" });

async function openImport(user: ReturnType<typeof userEvent.setup>) {
  renderApp("/skills");
  await user.click(await screen.findByRole("button", { name: /import from resume/i }));
  return screen.findByLabelText(/resume file/i);
}

describe("resume skill import", () => {
  beforeEach(() => {
    signIn();
    convert.mockResolvedValue("# Jane\n## Skills\nPython");
  });

  it("shows proposals as not saved, then creates only the selected skills as unverified", async () => {
    const created: unknown[] = [];
    server.use(
      http.post(api("/skills"), async ({ request }) => {
        created.push(await request.json());
        return ok({ id: "sk-new" }, {}, 201);
      }),
    );
    const user = userEvent.setup();
    const input = await openImport(user);
    await user.upload(input, file);

    expect(await screen.findByText(/not saved yet/i)).toBeInTheDocument();
    expect(screen.getByText(/Built ETL pipelines in Python/)).toBeInTheDocument();
    expect(created).toHaveLength(0);

    await user.click(screen.getByRole("checkbox", { name: "Docker" }));
    await user.click(screen.getByRole("button", { name: /add 1 skill as unverified/i }));

    expect(await screen.findByText(/Added 1 skill as unverified/i)).toBeInTheDocument();
    expect(created).toEqual([{ name: "Python", category: "Backend", proficiency: "advanced" }]);
  });

  it("reports skills that already exist and ones that fail", async () => {
    server.use(
      http.post(api("/skills"), async ({ request }) => {
        const { name } = (await request.json()) as { name: string };
        return name === "Python"
          ? fail(409, "CONFLICT", "Skill exists")
          : fail(500, "INTERNAL_ERROR", "x");
      }),
    );
    const user = userEvent.setup();
    await user.upload(await openImport(user), file);
    await user.click(await screen.findByRole("button", { name: /add 2 skills/i }));
    expect(await screen.findByText(/Already in your list: Python/)).toBeInTheDocument();
    expect(screen.getByText(/Docker —/)).toBeInTheDocument();
  });

  it("shows an unreadable-file error without calling the backend", async () => {
    convert.mockRejectedValue(
      new ResumeFileError("No readable text found. Scanned resumes are not supported."),
    );
    let called = false;
    server.use(
      http.post(api("/career-profile/resume/extract-skills"), () => {
        called = true;
        return HttpResponse.json({});
      }),
    );
    const user = userEvent.setup();
    await user.upload(await openImport(user), file);
    expect(await screen.findByRole("alert")).toHaveTextContent(/no readable text/i);
    expect(called).toBe(false);
  });

  it("shows a provider error and retries", async () => {
    let calls = 0;
    server.use(
      http.post(api("/career-profile/resume/extract-skills"), () => {
        calls += 1;
        return calls === 1
          ? fail(503, "PROVIDER_UNAVAILABLE", "down")
          : ok({ skills: [], truncated: false });
      }),
    );
    const user = userEvent.setup();
    await user.upload(await openImport(user), file);
    expect(await screen.findByRole("alert")).toHaveTextContent(/AI provider is unavailable/i);
    await user.click(screen.getByRole("button", { name: /retry/i }));
    expect(await screen.findByText(/no skills found in this resume/i)).toBeInTheDocument();
    await waitFor(() => expect(calls).toBe(2));
  });
});
