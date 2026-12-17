import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http as mswHttp, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { api, fail } from "@/mocks/handlers";
import { useAuthStore } from "@/store/auth-store";
import { useNetworkStore } from "@/store/network-store";
import { renderApp, signIn } from "@/test/render";
import { server } from "@/test/server";

describe("auth guard and login", () => {
  it("redirects to login with the original path", async () => {
    const { router } = renderApp("/jobs?q=python");
    await screen.findByRole("button", { name: /sign in/i });
    expect(router.state.location.pathname).toBe("/login");
    expect(new URLSearchParams(router.state.location.search).get("next")).toBe("/jobs?q=python");
  });

  it("validates the form before calling the API", async () => {
    const user = userEvent.setup();
    renderApp("/login");
    await user.click(await screen.findByRole("button", { name: /sign in/i }));
    expect(await screen.findByText("Enter your username")).toBeInTheDocument();
    expect(screen.getByText("Enter your password")).toBeInTheDocument();
    expect(useAuthStore.getState().token).toBeNull();
  });

  it("signs in and goes to the safe next path", async () => {
    const user = userEvent.setup();
    const { router } = renderApp("/login?next=%2F%2Fevil.example");
    await user.type(await screen.findByLabelText("Username"), "demo");
    await user.type(screen.getByLabelText("Password"), "a-long-test-password");
    await user.click(screen.getByRole("button", { name: /sign in/i }));
    await waitFor(() => expect(router.state.location.pathname).toBe("/"));
    expect(useAuthStore.getState().token).toBe("test-token");
  });

  it("shows invalid credentials", async () => {
    const user = userEvent.setup();
    server.use(
      mswHttp.post(api("/auth/login"), () =>
        fail(401, "INVALID_CREDENTIALS", "Invalid credentials"),
      ),
    );
    renderApp("/login");
    await user.type(await screen.findByLabelText("Username"), "demo");
    await user.type(screen.getByLabelText("Password"), "wrong-password-x");
    await user.click(screen.getByRole("button", { name: /sign in/i }));
    expect(await screen.findByText("Incorrect username or password.")).toBeInTheDocument();
  });

  it("returns to login when the session expires", async () => {
    signIn();
    server.use(
      mswHttp.get(api("/dashboard/overview"), () => fail(401, "NOT_AUTHENTICATED", "Expired")),
    );
    const { router } = renderApp("/");
    await waitFor(() => expect(router.state.location.pathname).toBe("/login"));
    expect(useAuthStore.getState().token).toBeNull();
  });
});

describe("overview", () => {
  it("renders backend numbers", async () => {
    signIn();
    renderApp("/");
    expect(await screen.findByText("67%")).toBeInTheDocument();
    expect(screen.getByText("4 / 10")).toBeInTheDocument();
    expect(await screen.findByText("Backend Engineer · round 1")).toBeInTheDocument();
  });

  it("shows an error with retry when the overview fails", async () => {
    signIn();
    server.use(mswHttp.get(api("/dashboard/overview"), () => fail(500, "INTERNAL_ERROR", "boom")));
    renderApp("/");
    expect(
      await screen.findByRole("button", { name: /retry/i }, { timeout: 5000 }),
    ).toBeInTheDocument();
  });

  it("shows the offline banner when the API is unreachable", async () => {
    signIn();
    server.use(mswHttp.get(api("/dashboard/overview"), () => HttpResponse.error()));
    renderApp("/");
    await waitFor(() => expect(useNetworkStore.getState().apiReachable).toBe(false), {
      timeout: 5000,
    });
    expect((await screen.findAllByText(/offline|cannot reach/i)).length).toBeGreaterThan(0);
  });
});

describe("pages render with mocked data", () => {
  it.each([
    ["/jobs", "Backend Engineer"],
    ["/applications", "Backend Engineer"],
    ["/skills", "Python"],
    ["/notifications", "Follow up: Example Corp"],
    ["/learning", "Kubernetes basics"],
    ["/recruiters", "Test Recruiter"],
    ["/assistant", "Which skills next?"],
  ])("%s", async (path, text) => {
    signIn();
    renderApp(path);
    expect((await screen.findAllByText(text, {}, { timeout: 5000 })).length).toBeGreaterThan(0);
  });

  it("shows not found for unknown routes", async () => {
    signIn();
    renderApp("/does-not-exist");
    expect(await screen.findByText("Page not found")).toBeInTheDocument();
  });
});
