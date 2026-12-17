/**
 * Kanban view: one column per backend status. Moves use menus (keyboard accessible) and offer
 * only the transitions the backend allows; the card moves after the backend confirms.
 */
import { ChevronDown } from "lucide-react";
import { Link } from "react-router";
import { toast } from "sonner";
import { StatusBadge, statusLabel } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { Menu } from "@/components/ui/menu";
import type { Application } from "@/features/applications/api";
import { useUpdateApplication } from "@/features/applications/hooks";
import { APPLICATION_STATUSES } from "@/lib/constants";
import { errorMessage } from "@/lib/errors";
import { formatDate } from "@/lib/formatters";
import { useIsOffline } from "@/store/network-store";

function Card({ app }: { app: Application }) {
  const update = useUpdateApplication();
  const offline = useIsOffline();
  const moves = app.allowed_statuses ?? [];
  return (
    <li className="rounded-md border border-border bg-surface p-3 text-sm">
      <Link
        to={`/applications/${app.id}`}
        className="font-medium hover:text-accent hover:underline"
      >
        {app.role}
      </Link>
      <p className="text-muted-foreground">{app.company.name}</p>
      {app.next_follow_up && (
        <p className="mt-1 text-xs text-muted-foreground">
          Follow up {formatDate(app.next_follow_up)}
        </p>
      )}
      {moves.length > 0 && (
        <div className="mt-2">
          <Menu
            label="Move to"
            trigger={
              <Button
                size="sm"
                variant="ghost"
                disabled={offline || update.isPending}
                aria-label={`Move ${app.role} to another stage`}
              >
                Move
                <ChevronDown className="h-3 w-3" aria-hidden />
              </Button>
            }
            items={moves.map((s) => ({
              label: statusLabel("application", s),
              onSelect: () =>
                update.mutate(
                  { id: app.id, body: { status: s } },
                  { onError: (err) => toast.error(errorMessage(err)) },
                ),
            }))}
          />
        </div>
      )}
    </li>
  );
}

export function ApplicationBoard({ applications }: { applications: Application[] }) {
  return (
    <div className="flex gap-3 overflow-x-auto pb-2">
      {APPLICATION_STATUSES.map((status) => {
        const column = applications.filter((a) => a.status === status);
        return (
          <section
            key={status}
            aria-label={statusLabel("application", status)}
            className="w-64 shrink-0 rounded-lg bg-surface-muted p-2"
          >
            <h2 className="mb-2 flex items-center justify-between px-1">
              <StatusBadge domain="application" value={status} />
              <span className="text-xs text-muted-foreground">{column.length}</span>
            </h2>
            <ul className="flex flex-col gap-2">
              {column.map((a) => (
                <Card key={a.id} app={a} />
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
