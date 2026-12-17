/** Renders app routes with fresh providers and an in-memory router. */
import { render } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { createQueryClient } from "@/app/query-client";
import { AppProviders } from "@/app/providers";
import { routes } from "@/app/router";
import { useAuthStore } from "@/store/auth-store";

export function signIn(): void {
  useAuthStore.getState().setSession("test-token", 3600);
  useAuthStore.getState().setUser({ id: "u-1", username: "demo" });
}

export function renderApp(path = "/") {
  const queryClient = createQueryClient();
  queryClient.setDefaultOptions({
    queries: { ...queryClient.getDefaultOptions().queries, retry: false },
  });
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  const onSessionExpired = () => void router.navigate("/login?reason=expired", { replace: true });
  const utils = render(
    <AppProviders queryClient={queryClient} onSessionExpired={onSessionExpired}>
      <RouterProvider router={router} />
    </AppProviders>,
  );
  return { ...utils, router, queryClient };
}
