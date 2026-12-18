import { Download, Upload } from "lucide-react";
import { useState } from "react";
import { EmptyState, QueryState } from "@/components/feedback/states";
import { DefinitionList, Panel } from "@/components/common/layout-parts";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Pagination } from "@/components/tables/DataTable";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import type { SyncEvent } from "@/features/sync/api";
import { useSyncActions, useSyncQueue, useSyncStatus } from "@/features/sync/hooks";
import { SYNC_STATUSES } from "@/lib/constants";
import { formatDateTime, humanize } from "@/lib/formatters";
import { readString } from "@/lib/utils";
import { useIsOffline } from "@/store/network-store";

type Resolution = "keep_local" | "keep_remote";
const RESOLUTION_TEXT: Record<Resolution, string> = {
  keep_local: "Overwrites the GitHub file with your current local record.",
  keep_remote: "Keeps GitHub's file as it is; your next local change will overwrite it.",
};

function QueueItem({ event }: { event: SyncEvent }) {
  const { resolve } = useSyncActions();
  const offline = useIsOffline();
  const [choice, setChoice] = useState<Resolution | null>(null);
  const path = readString(event.conflict_data, "path");
  const error = readString(event.conflict_data, "error");
  return (
    <li className="flex flex-col gap-2 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge>{event.operation}</Badge>
          <StatusBadge domain="sync" value={event.sync_status} />
          <span className="font-medium">{path ?? event.entity_id}</span>
        </div>
        <p className="text-xs text-muted-foreground">
          {formatDateTime(event.created_at)}
          {error && ` · ${humanize(error)}`}
        </p>
      </div>
      {event.sync_status === "conflict" && (
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="secondary"
            disabled={offline}
            onClick={() => setChoice("keep_local")}
          >
            Keep local
          </Button>
          <Button
            size="sm"
            variant="secondary"
            disabled={offline}
            onClick={() => setChoice("keep_remote")}
          >
            Keep GitHub's
          </Button>
        </div>
      )}
      {choice && (
        <ConfirmDialog
          open
          onOpenChange={(o) => !o && setChoice(null)}
          title={choice === "keep_local" ? "Keep your local version?" : "Keep GitHub's version?"}
          description={RESOLUTION_TEXT[choice]}
          confirmLabel="Resolve conflict"
          onConfirm={() => resolve.mutateAsync({ id: event.id, resolution: choice })}
        />
      )}
    </li>
  );
}

export function SyncPanel() {
  const status = useSyncStatus();
  const [page, setPage] = useState(1);
  const queue = useSyncQueue(page);
  const { push, pull } = useSyncActions();
  const offline = useIsOffline();
  return (
    <div className="flex flex-col gap-4">
      <Panel
        title="GitHub synchronisation"
        actions={
          status.data?.configured && (
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="secondary"
                loading={push.isPending}
                disabled={offline}
                onClick={() => push.mutate()}
              >
                <Upload className="h-4 w-4" aria-hidden />
                Push
              </Button>
              <Button
                size="sm"
                variant="secondary"
                loading={pull.isPending}
                disabled={offline}
                onClick={() => pull.mutate()}
              >
                <Download className="h-4 w-4" aria-hidden />
                Pull decisions
              </Button>
            </div>
          )
        }
      >
        <QueryState query={status}>
          {(s) =>
            s.configured ? (
              <DefinitionList
                items={[
                  ["Repository", `${s.repo ?? "—"} (${s.branch ?? "main"})`],
                  ["Last push", formatDateTime(s.last_push_at)],
                  ["Last pull", formatDateTime(s.last_pull_at)],
                  [
                    "Events",
                    <span key="e" className="flex flex-wrap gap-2">
                      {SYNC_STATUSES.map((k) => (
                        <span key={k} className="inline-flex items-center gap-1">
                          <StatusBadge domain="sync" value={k} />
                          <span className="tabular-nums">{s.events[k] ?? 0}</span>
                        </span>
                      ))}
                    </span>,
                  ],
                ]}
              />
            ) : (
              <EmptyState
                title="GitHub sync is not configured"
                description="Set GITHUB_SYNC_REPO in the backend .env and store the token in Windows Credential Manager."
              />
            )
          }
        </QueryState>
      </Panel>
      <Panel title="Needs attention (pending, conflicts, failures)">
        <QueryState
          query={queue}
          isEmpty={(d) => d.items.length === 0}
          empty={
            <EmptyState title="Nothing waiting" description="All sync operations are complete." />
          }
        >
          {(d) => (
            <>
              <ul className="divide-y divide-border">
                {d.items.map((e) => (
                  <QueueItem key={e.id} event={e} />
                ))}
              </ul>
              <Pagination meta={d.meta} onPage={setPage} />
            </>
          )}
        </QueryState>
      </Panel>
    </div>
  );
}
