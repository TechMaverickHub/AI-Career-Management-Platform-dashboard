/**
 * The Naukri update queue with its true state. "Approved" is not "done": only `verified` is.
 */
import { Check } from "lucide-react";
import { useState } from "react";
import { EmptyState, QueryState } from "@/components/feedback/states";
import { PlainText } from "@/components/common/layout-parts";
import { StatusBadge, statusLabel } from "@/components/common/StatusBadge";
import { Pagination } from "@/components/tables/DataTable";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Select, toOptions } from "@/components/ui/form";
import { CopyButton } from "@/features/profile-optimizer/components/CopyButton";
import { HelperGuide } from "@/features/profile-optimizer/components/HelperGuide";
import {
  SECTION_LABELS,
  UPDATE_USER_ACTIONS,
  type ProfileUpdate,
} from "@/features/profile-optimizer/api";
import { useUpdateAction, useUpdates } from "@/features/profile-optimizer/hooks";
import { UPDATE_STATUSES, type UpdateStatus } from "@/lib/constants";
import { formatDateTime } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import { useIsOffline } from "@/store/network-store";

const STEPS: UpdateStatus[] = ["approved", "queued", "ready_for_review", "user_saved", "verified"];
const STEP_LABELS = ["Approved", "Queued", "Filled in browser", "Saved by you", "Verified"];
// Revalidation sits between queued and filled; it counts as having reached "queued".
const STEP_INDEX: Partial<Record<UpdateStatus, number>> = {
  approved: 0,
  queued: 1,
  local_revalidation: 1,
  ready_for_review: 2,
  user_saved: 3,
  verified: 4,
};

export function UpdateProgress({ status }: { status: UpdateStatus }) {
  const reached = STEP_INDEX[status] ?? -1;
  return (
    <ol
      className="flex flex-wrap items-center gap-1 text-xs"
      aria-label={`Progress: ${statusLabel("update", status)}`}
    >
      {STEP_LABELS.map((label, i) => (
        <li key={label} className="flex items-center gap-1">
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-2 py-0.5",
              i < reached && "bg-success-muted text-success",
              i === reached && "bg-accent-muted font-medium text-accent",
              i > reached && "bg-surface-muted text-muted-foreground",
            )}
            aria-current={i === reached ? "step" : undefined}
          >
            {i < reached && <Check className="h-3 w-3" aria-hidden />}
            {label}
          </span>
          {i < STEPS.length - 1 && (
            <span aria-hidden className="text-muted-foreground">
              ›
            </span>
          )}
        </li>
      ))}
    </ol>
  );
}

// Statuses the helper still has work to do on.
const FOR_HELPER = new Set<UpdateStatus>([
  "approved",
  "queued",
  "local_revalidation",
  "ready_for_review",
  "user_saved",
]);

type Action = "markSaved" | "retry" | "cancel";
const CONFIRM: Record<
  Action,
  { title: string; description: string; label: string; danger?: boolean }
> = {
  markSaved: {
    title: "Did you click Save on Naukri?",
    description:
      "Confirm only after you saved the filled content on Naukri yourself. The helper then verifies it with a screenshot.",
    label: "Yes, I saved it",
  },
  retry: {
    title: "Retry this update?",
    description: "It goes back into the queue for the helper.",
    label: "Retry",
  },
  cancel: {
    title: "Cancel this update?",
    description: "The approved content will not be applied to Naukri. This cannot be undone.",
    label: "Cancel update",
    danger: true,
  },
};

function UpdateItem({ update }: { update: ProfileUpdate }) {
  const act = useUpdateAction();
  const offline = useIsOffline();
  const [confirm, setConfirm] = useState<Action | null>(null);
  const allowed = (a: keyof typeof UPDATE_USER_ACTIONS) =>
    UPDATE_USER_ACTIONS[a].includes(update.status);
  const latest = update.verifications.at(-1);
  return (
    <li className="flex flex-col gap-3 py-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="font-medium">{SECTION_LABELS[update.section]}</span>
          <StatusBadge domain="update" value={update.status} />
        </div>
        <span className="text-xs text-muted-foreground">
          Queued {formatDateTime(update.queued_at)}
        </span>
      </div>
      <UpdateProgress status={update.status} />
      <PlainText
        text={update.approved_content}
        className="rounded-md bg-surface-muted p-3 text-sm"
      />
      {update.failure_reason && (
        <p className="text-sm text-danger">Reason: {update.failure_reason}</p>
      )}
      {latest && (
        <p className="text-xs text-muted-foreground">
          Verification {formatDateTime(latest.captured_at)}:{" "}
          {latest.content_matched ? "content matched" : "content did not match"}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <CopyButton text={update.approved_content} label="Copy text" />
        {allowed("saved") && (
          <Button size="sm" disabled={offline} onClick={() => setConfirm("markSaved")}>
            I saved it on Naukri…
          </Button>
        )}
        {allowed("retry") && (
          <Button
            size="sm"
            variant="secondary"
            disabled={offline}
            onClick={() => setConfirm("retry")}
          >
            Retry…
          </Button>
        )}
        {allowed("cancel") && (
          <Button size="sm" variant="ghost" disabled={offline} onClick={() => setConfirm("cancel")}>
            Cancel…
          </Button>
        )}
      </div>
      {confirm && (
        <ConfirmDialog
          open
          onOpenChange={(o) => !o && setConfirm(null)}
          title={CONFIRM[confirm].title}
          description={CONFIRM[confirm].description}
          confirmLabel={CONFIRM[confirm].label}
          tone={CONFIRM[confirm].danger ? "danger" : "primary"}
          onConfirm={() => act.mutateAsync({ id: update.id, action: confirm })}
        />
      )}
    </li>
  );
}

export function UpdateQueue() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const query = useUpdates({ page, page_size: 20, status });
  return (
    <div>
      <div className="mb-3 max-w-xs">
        <Select
          aria-label="Update status"
          placeholder="All statuses"
          options={toOptions(
            UPDATE_STATUSES,
            Object.fromEntries(UPDATE_STATUSES.map((s) => [s, statusLabel("update", s)])),
          )}
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
        />
      </div>
      <QueryState
        query={query}
        isEmpty={(d) => d.items.length === 0}
        empty={
          <EmptyState
            title="No Naukri updates"
            description="Approved headline and key-skills suggestions appear here, one per day."
          />
        }
      >
        {(data) => (
          <>
            {data.items.some((u) => FOR_HELPER.has(u.status)) && <HelperGuide />}
            <ul className="divide-y divide-border">
              {data.items.map((u) => (
                <UpdateItem key={u.id} update={u} />
              ))}
            </ul>
            <Pagination meta={data.meta} onPage={setPage} />
          </>
        )}
      </QueryState>
    </div>
  );
}
