/** Route-level error boundary: a safe message, never a stack trace. */
import { useRouteError } from "react-router";
import { ErrorState } from "@/components/feedback/states";

export function RouteErrorBoundary() {
  const error = useRouteError();
  if (import.meta.env.DEV) console.error(error);
  return (
    <div className="p-6">
      <ErrorState error={error} onRetry={() => window.location.reload()} />
    </div>
  );
}
