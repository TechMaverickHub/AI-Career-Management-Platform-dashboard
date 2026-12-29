import { Suspense } from "react";
import { Outlet } from "react-router";
import { LoadingBlock, OfflineBanner } from "@/components/feedback/states";
import { Header } from "@/layouts/Header";
import { MobileNavigation } from "@/layouts/MobileNavigation";
import { Sidebar } from "@/layouts/Sidebar";

export function DashboardLayout() {
  return (
    <div className="flex min-h-screen">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2"
      >
        Skip to content
      </a>
      <Sidebar />
      <MobileNavigation />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header />
        <main id="main" tabIndex={-1} className="mx-auto w-full max-w-7xl flex-1 p-4 md:p-6 lg:p-8">
          <OfflineBanner />
          <Suspense fallback={<LoadingBlock rows={6} />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  );
}
