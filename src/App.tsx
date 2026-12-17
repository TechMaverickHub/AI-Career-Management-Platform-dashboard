import { useCallback, useState } from "react";
import { createBrowserRouter, RouterProvider } from "react-router";
import { createQueryClient } from "@/app/query-client";
import { AppProviders } from "@/app/providers";
import { routes } from "@/app/router";

export function App() {
  const [queryClient] = useState(createQueryClient);
  const [router] = useState(() => createBrowserRouter(routes));
  const onSessionExpired = useCallback(() => {
    const here = window.location.pathname + window.location.search;
    if (window.location.pathname === "/login") return;
    void router.navigate(`/login?reason=expired&next=${encodeURIComponent(here)}`, {
      replace: true,
    });
  }, [router]);
  return (
    <AppProviders queryClient={queryClient} onSessionExpired={onSessionExpired}>
      <RouterProvider router={router} />
    </AppProviders>
  );
}
