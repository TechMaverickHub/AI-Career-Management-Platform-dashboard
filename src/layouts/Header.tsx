import {
  Bell,
  LogOut,
  Menu as MenuIcon,
  Monitor,
  Moon,
  Search,
  Settings,
  Sun,
  UserRound,
  WifiOff,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Menu } from "@/components/ui/menu";
import { useLogout, useMe } from "@/features/auth/hooks";
import { useOverview } from "@/features/dashboard/hooks";
import { ModelSwitcher } from "@/features/settings/components/ModelSwitcher";
import { useIsOffline } from "@/store/network-store";
import { useThemeStore, type ThemeMode } from "@/store/theme-store";
import { useUiStore } from "@/store/ui-store";

const THEME_ICON: Record<ThemeMode, typeof Sun> = { light: Sun, dark: Moon, system: Monitor };

function JobSearch() {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const term = q.trim();
    void navigate(term ? `/jobs?q=${encodeURIComponent(term)}` : "/jobs");
  };
  return (
    <form role="search" onSubmit={submit} className="relative hidden max-w-sm flex-1 sm:block">
      <Search
        className="pointer-events-none absolute top-2.5 left-2.5 h-4 w-4 text-muted-foreground"
        aria-hidden
      />
      <label htmlFor="global-search" className="sr-only">
        Search jobs
      </label>
      <input
        id="global-search"
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search jobs…"
        className="h-9 w-full rounded-full border border-transparent bg-surface-muted pr-3 pl-8 text-sm focus:border-border-strong focus:bg-surface"
      />
    </form>
  );
}

export function Header() {
  const setMobileNavOpen = useUiStore((s) => s.setMobileNavOpen);
  const mode = useThemeStore((s) => s.mode);
  const setMode = useThemeStore((s) => s.setMode);
  const offline = useIsOffline();
  const overview = useOverview();
  const me = useMe();
  const logout = useLogout();
  const navigate = useNavigate();
  const unread = overview.data?.notifications?.unread ?? 0;
  const ThemeIcon = THEME_ICON[mode];

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-surface/80 px-4 backdrop-blur md:px-6 lg:px-8">
      <Button
        variant="ghost"
        size="icon"
        className="md:hidden"
        aria-label="Open navigation"
        onClick={() => setMobileNavOpen(true)}
      >
        <MenuIcon className="h-5 w-5" aria-hidden />
      </Button>
      <JobSearch />
      <div className="ml-auto flex items-center gap-1">
        {offline && (
          <Badge tone="warning">
            <WifiOff className="h-3 w-3" aria-hidden />
            Offline
          </Badge>
        )}
        <ModelSwitcher />
        <Button variant="ghost" size="icon" asChild>
          <Link
            to="/notifications"
            aria-label={`Notifications, ${unread} unread`}
            className="relative"
          >
            <Bell className="h-4 w-4" aria-hidden />
            {unread > 0 && (
              <span className="absolute top-1 right-1 min-w-4 rounded-full bg-danger px-1 text-[10px] leading-4 font-semibold text-white">
                {unread > 99 ? "99+" : unread}
              </span>
            )}
          </Link>
        </Button>
        <Menu
          label="Theme"
          trigger={
            <Button variant="ghost" size="icon" aria-label={`Theme: ${mode}`}>
              <ThemeIcon className="h-4 w-4" aria-hidden />
            </Button>
          }
          items={(["light", "dark", "system"] as const).map((m) => {
            const Icon = THEME_ICON[m];
            return {
              label: m.charAt(0).toUpperCase() + m.slice(1) + (m === mode ? " ✓" : ""),
              icon: <Icon className="h-4 w-4" aria-hidden />,
              onSelect: () => setMode(m),
            };
          })}
        />
        <Menu
          label={me.data?.username ?? "Account"}
          trigger={
            <Button variant="ghost" size="icon" aria-label="Account menu">
              <UserRound className="h-4 w-4" aria-hidden />
            </Button>
          }
          items={[
            {
              label: "Settings",
              icon: <Settings className="h-4 w-4" aria-hidden />,
              onSelect: () => void navigate("/settings"),
            },
            {
              label: "Sign out",
              icon: <LogOut className="h-4 w-4" aria-hidden />,
              danger: true,
              onSelect: () => logout.mutate(),
            },
          ]}
        />
      </div>
    </header>
  );
}
