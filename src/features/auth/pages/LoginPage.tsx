import { zodResolver } from "@hookform/resolvers/zod";
import { BarChart3 } from "lucide-react";
import { useForm } from "react-hook-form";
import { Navigate, useNavigate, useSearchParams } from "react-router";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Field, Input, PasswordInput } from "@/components/ui/form";
import { useLogin } from "@/features/auth/hooks";
import { errorMessage } from "@/lib/errors";
import { safeNextPath } from "@/lib/utils";
import { hasValidSession, useAuthStore } from "@/store/auth-store";

const LoginSchema = z.object({
  username: z.string().trim().min(1, "Enter your username").max(50),
  password: z.string().min(1, "Enter your password").max(128),
});
type LoginForm = z.infer<typeof LoginSchema>;

export default function LoginPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const login = useLogin();
  const valid = useAuthStore(hasValidSession);
  const next = safeNextPath(params.get("next"));
  const expired = params.get("reason") === "expired";
  const form = useForm<LoginForm>({
    resolver: zodResolver(LoginSchema),
    defaultValues: { username: "", password: "" },
  });

  if (valid) return <Navigate to={next} replace />;

  const onSubmit = form.handleSubmit((values) =>
    login.mutate(values, { onSuccess: () => void navigate(next, { replace: true }) }),
  );

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm rounded-lg border border-border bg-surface p-8 shadow-card">
        <div className="mb-6 flex items-center gap-2">
          <span className="rounded-md bg-accent p-2 text-accent-foreground shadow-sm">
            <BarChart3 className="h-5 w-5" aria-hidden />
          </span>
          <h1 className="text-lg font-semibold">Career Platform</h1>
        </div>
        {expired && !login.isError && (
          <p
            role="status"
            className="mb-4 rounded-md bg-warning-muted px-3 py-2 text-sm text-warning"
          >
            Your session expired. Sign in again.
          </p>
        )}
        {login.isError && (
          <p role="alert" className="mb-4 rounded-md bg-danger-muted px-3 py-2 text-sm text-danger">
            {errorMessage(login.error)}
          </p>
        )}
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
          <Field label="Username" error={form.formState.errors.username?.message}>
            {(p) => <Input {...p} autoComplete="username" {...form.register("username")} />}
          </Field>
          <Field label="Password" error={form.formState.errors.password?.message}>
            {(p) => (
              <PasswordInput
                {...p}
                autoComplete="current-password"
                {...form.register("password")}
              />
            )}
          </Field>
          <Button type="submit" loading={login.isPending} className="mt-2 w-full">
            Sign in
          </Button>
        </form>
      </div>
    </main>
  );
}
