import { BarChart3, ChevronsLeft, ChevronsRight } from "lucide-react";
import { NavLink } from "react-router";
import { Button } from "@/components/ui/button";
import { Tooltip } from "@/components/ui/menu";
import { DueBadge } from "@/features/questions/components/DueBadge";
import { NAV_ITEMS } from "@/layouts/nav";
import { cn } from "@/lib/utils";
import { useUiStore } from "@/store/ui-store";

export function NavList({
  collapsed,
  onNavigate,
}: {
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  return (
    <ul className="flex flex-col gap-0.5">
      {NAV_ITEMS.map(({ to, label, icon: Icon }) => {
        const link = (
          <NavLink
            to={to}
            end={to === "/"}
            onClick={onNavigate}
            aria-label={collapsed ? label : undefined}
            className={({ isActive }) =>
              cn(
                "flex h-9 items-center gap-2.5 rounded-md px-2.5 text-sm",
                isActive
                  ? "bg-accent-muted font-medium text-accent"
                  : "text-muted-foreground hover:bg-surface-muted hover:text-foreground",
                collapsed && "justify-center px-0",
              )
            }
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden />
            {!collapsed && <span className="truncate">{label}</span>}
            {!collapsed && to === "/questions" && <DueBadge />}
          </NavLink>
        );
        return <li key={to}>{collapsed ? <Tooltip content={label}>{link}</Tooltip> : link}</li>;
      })}
    </ul>
  );
}

/** Persistent on desktop; icon-only when collapsed (default on tablet widths via the toggle). */
export function Sidebar() {
  const collapsed = useUiStore((s) => s.sidebarCollapsed);
  const toggle = useUiStore((s) => s.toggleSidebar);
  return (
    <aside
      className={cn(
        "sticky top-0 hidden h-screen shrink-0 flex-col border-r border-border bg-surface md:flex",
        collapsed ? "w-16" : "w-16 lg:w-60",
      )}
    >
      <div className="flex h-14 items-center gap-2 border-b border-border px-4">
        <BarChart3 className="h-5 w-5 shrink-0 text-accent" aria-hidden />
        <span className={cn("font-semibold", collapsed ? "sr-only" : "hidden lg:inline")}>
          Career Platform
        </span>
      </div>
      <nav aria-label="Main" className="flex-1 overflow-y-auto p-2">
        <div className={cn(collapsed ? "" : "lg:hidden")}>
          <NavList collapsed />
        </div>
        {!collapsed && (
          <div className="hidden lg:block">
            <NavList collapsed={false} />
          </div>
        )}
      </nav>
      <div className="hidden border-t border-border p-2 lg:block">
        <Button
          variant="ghost"
          size="sm"
          className="w-full"
          onClick={toggle}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? (
            <ChevronsRight className="h-4 w-4" aria-hidden />
          ) : (
            <ChevronsLeft className="h-4 w-4" aria-hidden />
          )}
        </Button>
      </div>
    </aside>
  );
}
