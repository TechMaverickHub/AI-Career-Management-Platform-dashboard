import { CheckCheck } from "lucide-react";
import { Link } from "react-router";
import { EmptyState, QueryState } from "@/components/feedback/states";
import { PageHeader, Panel } from "@/components/common/layout-parts";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Pagination } from "@/components/tables/DataTable";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, toOptions } from "@/components/ui/form";
import {
  NOTIFICATION_LABELS,
  notificationTarget,
  type AppNotification,
} from "@/features/notifications/api";
import { useMarkAllRead, useMarkRead, useNotifications } from "@/features/notifications/hooks";
import { useListParams } from "@/hooks/use-list-params";
import { NOTIFICATION_TYPES, PRIORITIES } from "@/lib/constants";
import { formatDateTime, formatRelative } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import { useIsOffline } from "@/store/network-store";

function Item({ n }: { n: AppNotification }) {
  const markRead = useMarkRead();
  const offline = useIsOffline();
  const target = notificationTarget(n);
  const unread = n.read_at === null;
  const open = () => unread && !offline && markRead.mutate(n.id);
  return (
    <li
      className={cn(
        "flex flex-col gap-1 py-3 sm:flex-row sm:items-start sm:justify-between",
        unread && "font-medium",
      )}
    >
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          {unread && <span className="h-2 w-2 rounded-full bg-accent" aria-label="Unread" />}
          <Badge>{NOTIFICATION_LABELS[n.notification_type] ?? n.notification_type}</Badge>
          <StatusBadge domain="priority" value={n.priority} />
          <span
            className="text-xs font-normal text-muted-foreground"
            title={formatDateTime(n.created_at)}
          >
            {formatRelative(n.created_at)}
          </span>
        </div>
        {target ? (
          <Link to={target} onClick={open} className="text-sm hover:text-accent hover:underline">
            {n.title}
          </Link>
        ) : (
          <span className="text-sm">{n.title}</span>
        )}
        <p className="text-sm font-normal text-muted-foreground">{n.message}</p>
      </div>
      {unread && (
        <Button size="sm" variant="ghost" disabled={offline} onClick={() => markRead.mutate(n.id)}>
          Mark read
        </Button>
      )}
    </li>
  );
}

export default function NotificationsPage() {
  const { values, page, setValue, setPage } = useListParams([
    "read",
    "priority",
    "notification_type",
  ] as const);
  const query = useNotifications({ page, page_size: 20, ...values });
  const markAll = useMarkAllRead();
  const offline = useIsOffline();
  return (
    <>
      <PageHeader
        title="Notifications"
        description="Reminders created by the backend. Telegram delivery, when configured, sends counts only."
        actions={
          <Button
            variant="secondary"
            loading={markAll.isPending}
            disabled={offline}
            onClick={() => markAll.mutate()}
          >
            <CheckCheck className="h-4 w-4" aria-hidden />
            Mark all read
          </Button>
        }
      />
      <Panel>
        <div className="mb-4 grid gap-2 sm:grid-cols-3">
          <Select
            aria-label="Read state"
            placeholder="All"
            options={[
              { value: "false", label: "Unread" },
              { value: "true", label: "Read" },
            ]}
            value={values.read}
            onChange={(e) => setValue("read", e.target.value)}
          />
          <Select
            aria-label="Category"
            placeholder="All categories"
            options={toOptions(NOTIFICATION_TYPES, NOTIFICATION_LABELS)}
            value={values.notification_type}
            onChange={(e) => setValue("notification_type", e.target.value)}
          />
          <Select
            aria-label="Priority"
            placeholder="Any priority"
            options={toOptions(PRIORITIES)}
            value={values.priority}
            onChange={(e) => setValue("priority", e.target.value)}
          />
        </div>
        <QueryState
          query={query}
          isEmpty={(d) => d.items.length === 0}
          empty={
            <EmptyState
              title="You're all caught up"
              description="Follow-up and interview reminders appear here."
            />
          }
        >
          {(d) => (
            <>
              <ul className="divide-y divide-border">
                {d.items.map((n) => (
                  <Item key={n.id} n={n} />
                ))}
              </ul>
              <Pagination meta={d.meta} onPage={setPage} />
            </>
          )}
        </QueryState>
      </Panel>
    </>
  );
}
