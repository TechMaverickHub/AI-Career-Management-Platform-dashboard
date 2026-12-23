import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http } from "msw";
import { beforeEach, describe, expect, it } from "vitest";
import { api, fail, ok } from "@/mocks/handlers";
import { fixtures as f } from "@/mocks/data";
import { renderApp, signIn } from "@/test/render";
import { server } from "@/test/server";

async function openSwitcher(user: ReturnType<typeof userEvent.setup>) {
  renderApp("/");
  await user.click(await screen.findByRole("button", { name: /ai model/i }));
  return screen.findByRole("dialog", { name: /ai model/i });
}

describe("model switcher", () => {
  beforeEach(() => signIn());

  it("switches provider and picks one of its models", async () => {
    const bodies: unknown[] = [];
    server.use(
      http.get(api("/settings/providers/openrouter/models"), () =>
        ok({ provider: "openrouter", models: ["a/b:free", "c/d:free"] }),
      ),
      http.patch(api("/settings"), async ({ request }) => {
        bodies.push(await request.json());
        return ok(f.settings);
      }),
    );
    const user = userEvent.setup();
    const dialog = await openSwitcher(user);
    await user.selectOptions(within(dialog).getByLabelText("Provider"), "openrouter");
    const model = await within(dialog).findByRole("combobox", { name: /openrouter model/i });
    await user.selectOptions(model, "c/d:free");
    await user.click(within(dialog).getByRole("button", { name: /switch model/i }));

    await waitFor(() =>
      expect(bodies).toEqual([
        { primary_provider: "openrouter", models: { openrouter: "c/d:free" } },
      ]),
    );
  });

  it("falls back to typing when the model list cannot be read", async () => {
    server.use(
      http.get(api("/settings/providers/groq/models"), () =>
        fail(503, "PROVIDER_UNAVAILABLE", "down"),
      ),
    );
    const user = userEvent.setup();
    const dialog = await openSwitcher(user);

    expect(await within(dialog).findByText(/model list unavailable/i)).toBeInTheDocument();
    expect(within(dialog).getByRole("textbox", { name: /groq model/i })).toHaveValue(
      "openai/gpt-oss-20b",
    );
  });
});
