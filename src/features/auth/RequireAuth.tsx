/** Route guard: no valid session → /login?next=<current path>. */
import { Navigate, Outlet, useLocation } from "react-router";
import { hasValidSession, useAuthStore } from "@/store/auth-store";

export function RequireAuth() {
  const location = useLocation();
  const valid = useAuthStore(hasValidSession);
  if (!valid) {
    const next = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?next=${next}`} replace />;
  }
  return <Outlet />;
}
