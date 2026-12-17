import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router";
import { z } from "zod";
import { DefinitionList, Panel } from "@/components/common/layout-parts";
import { QueryState } from "@/components/feedback/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input, Select } from "@/components/ui/form";
import { useHealth } from "@/features/dashboard/hooks";
import { useChangePassword } from "@/features/settings/hooks";
import { applyServerErrors } from "@/lib/form-errors";
import { useAuthStore } from "@/store/auth-store";
import { useIsOffline } from "@/store/network-store";
import { usePrefsStore } from "@/store/prefs-store";
import { useThemeStore, type ThemeMode } from "@/store/theme-store";

function Appearance() {
  const mode = useThemeStore((s) => s.mode);
  const setMode = useThemeStore((s) => s.setMode);
  const desktop = usePrefsStore((s) => s.desktopNotifications);
  const setDesktop = usePrefsStore((s) => s.setDesktopNotifications);
  const supported = typeof window !== "undefined" && "Notification" in window;
  const toggleDesktop = async (on: boolean) => {
    if (on && supported && Notification.permission !== "granted") {
      const result = await Notification.requestPermission();
      if (result !== "granted") return;
    }
    setDesktop(on);
  };
  return (
    <Panel title="Appearance and alerts">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Theme">
          {(p) => (
            <Select
              {...p}
              value={mode}
              onChange={(e) => setMode(e.target.value as ThemeMode)}
              options={[
                { value: "system", label: "Match system" },
                { value: "light", label: "Light" },
                { value: "dark", label: "Dark" },
              ]}
            />
          )}
        </Field>
        <div className="flex flex-col justify-end gap-1 pb-2">
          <Checkbox
            label="Desktop notifications for new reminders"
            checked={desktop}
            disabled={!supported}
            onChange={(e) => void toggleDesktop(e.target.checked)}
          />
          {!supported && (
            <span className="text-xs text-muted-foreground">Not supported in this browser.</span>
          )}
          {supported && Notification.permission === "denied" && (
            <span className="text-xs text-warning">Blocked in browser settings.</span>
          )}
        </div>
      </div>
    </Panel>
  );
}

const PasswordSchema = z
  .object({
    current_password: z.string().min(1, "Required").max(128),
    new_password: z.string().min(12, "At least 12 characters").max(128),
    confirm: z.string(),
  })
  .refine((v) => v.new_password === v.confirm, {
    path: ["confirm"],
    message: "Passwords do not match",
  })
  .refine((v) => v.new_password !== v.current_password, {
    path: ["new_password"],
    message: "Must differ from the current password",
  });
type PasswordForm = z.infer<typeof PasswordSchema>;

function ChangePassword() {
  const change = useChangePassword();
  const clear = useAuthStore((s) => s.clear);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const offline = useIsOffline();
  const form = useForm<PasswordForm>({
    resolver: zodResolver(PasswordSchema),
    defaultValues: { current_password: "", new_password: "", confirm: "" },
  });
  const e = form.formState.errors;
  const onSubmit = form.handleSubmit((v) =>
    change.mutate(
      { current_password: v.current_password, new_password: v.new_password },
      {
        // Every token is revoked: end the session locally too.
        onSuccess: () => {
          clear();
          queryClient.clear();
          void navigate("/login", { replace: true });
        },
        onError: (err) =>
          applyServerErrors(err, form.setError, ["current_password", "new_password"]),
      },
    ),
  );
  return (
    <Panel title="Change password">
      <form onSubmit={onSubmit} noValidate className="grid gap-4 sm:grid-cols-3">
        <Field label="Current password" error={e.current_password?.message}>
          {(p) => (
            <Input
              {...p}
              type="password"
              autoComplete="current-password"
              {...form.register("current_password")}
            />
          )}
        </Field>
        <Field label="New password" error={e.new_password?.message} hint="12–128 characters">
          {(p) => (
            <Input
              {...p}
              type="password"
              autoComplete="new-password"
              {...form.register("new_password")}
            />
          )}
        </Field>
        <Field label="Confirm new password" error={e.confirm?.message}>
          {(p) => (
            <Input
              {...p}
              type="password"
              autoComplete="new-password"
              {...form.register("confirm")}
            />
          )}
        </Field>
        <div className="flex items-center justify-between gap-2 sm:col-span-3">
          <p className="text-xs text-muted-foreground">Signs you out everywhere.</p>
          <Button type="submit" loading={change.isPending} disabled={offline}>
            Change password
          </Button>
        </div>
      </form>
    </Panel>
  );
}

function SystemHealth() {
  const health = useHealth();
  return (
    <Panel title="System">
      <QueryState query={health}>
        {(h) => (
          <DefinitionList
            items={[
              [
                "Backend",
                <Badge key="b" tone={h.status === "ok" ? "success" : "warning"}>
                  {h.status === "ok" ? "OK" : "Degraded"}
                </Badge>,
              ],
              ["Database", h.database],
              [
                "Migrations",
                h.migrations.up_to_date
                  ? "Up to date"
                  : `Behind (${h.migrations.current ?? "none"} → ${h.migrations.head ?? "?"})`,
              ],
              ["Version", h.version],
            ]}
          />
        )}
      </QueryState>
    </Panel>
  );
}

export function GeneralSettings() {
  return (
    <div className="flex flex-col gap-4">
      <Appearance />
      <ChangePassword />
      <SystemHealth />
    </div>
  );
}
