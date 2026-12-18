/** Company job-board feeds (Greenhouse, Lever) and background collection runs. */
import { RefreshCw, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { EmptyState, QueryState } from "@/components/feedback/states";
import { Panel } from "@/components/common/layout-parts";
import { DataTable, type Column } from "@/components/tables/DataTable";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Checkbox, Field, Input, Select, toOptions } from "@/components/ui/form";
import type { JobFeed } from "@/features/jobs/api";
import { useCollectionRun, useFeedMutations, useFeeds } from "@/features/jobs/hooks";
import { FEED_PROVIDERS, type FeedProvider } from "@/lib/constants";
import { errorMessage } from "@/lib/errors";
import { formatDateTime, humanize } from "@/lib/formatters";
import { readNumber, readString } from "@/lib/utils";
import { useIsOffline } from "@/store/network-store";

const BOARD = /^[A-Za-z0-9_-]{1,100}$/;

function AddFeedForm() {
  const { create } = useFeedMutations();
  const [provider, setProvider] = useState<FeedProvider>("greenhouse");
  const [board, setBoard] = useState("");
  const [company, setCompany] = useState("");
  const boardError = board && !BOARD.test(board) ? "Letters, digits, - and _ only" : undefined;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!board || boardError || !company.trim()) return;
    create.mutate(
      { provider, board, company_name: company.trim() },
      {
        onSuccess: () => {
          setBoard("");
          setCompany("");
        },
      },
    );
  };
  return (
    <form onSubmit={submit} className="grid items-end gap-3 sm:grid-cols-4">
      <Field label="Provider">
        {(p) => (
          <Select
            {...p}
            options={toOptions(FEED_PROVIDERS)}
            value={provider}
            onChange={(e) => setProvider(e.target.value as FeedProvider)}
          />
        )}
      </Field>
      <Field
        label="Board name"
        error={boardError ?? (create.isError ? errorMessage(create.error) : undefined)}
        hint="From boards.greenhouse.io/{board} or jobs.lever.co/{board}"
      >
        {(p) => <Input {...p} value={board} onChange={(e) => setBoard(e.target.value)} />}
      </Field>
      <Field label="Company">
        {(p) => <Input {...p} value={company} onChange={(e) => setCompany(e.target.value)} />}
      </Field>
      <Button
        type="submit"
        loading={create.isPending}
        disabled={!board || Boolean(boardError) || !company.trim()}
      >
        Add feed
      </Button>
    </form>
  );
}

function RunStatus({ runId }: { runId: string }) {
  const run = useCollectionRun(runId);
  if (!run.data) return null;
  const r = run.data;
  const totals = r.feed_results.reduce<{ created: number; seen: number }>(
    (t, f) => ({
      created: t.created + readNumber(f, "created"),
      seen: t.seen + readNumber(f, "seen"),
    }),
    { created: 0, seen: 0 },
  );
  return (
    <p role="status" className="mt-3 text-sm">
      Collection {humanize(r.status).toLowerCase()}
      {r.status !== "running" &&
        ` · ${totals.created} new, ${totals.seen} seen, ${r.expired} expired, ${r.archived} archived`}
      {r.feed_results
        .filter((f) => readString(f, "status") === "failed")
        .map((f, i) => (
          <Badge key={readString(f, "feed_id") ?? i} tone="danger" className="ml-2">
            {readString(f, "board") ?? "Feed"}: {readString(f, "error") ?? "failed"}
          </Badge>
        ))}
    </p>
  );
}

export function FeedsPanel() {
  const feeds = useFeeds();
  const { update, remove, refresh } = useFeedMutations();
  const offline = useIsOffline();
  const [runId, setRunId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<JobFeed | null>(null);

  const columns: Column<JobFeed>[] = [
    {
      key: "company",
      header: "Company",
      cell: (f) => <span className="font-medium">{f.company_name}</span>,
    },
    { key: "board", header: "Board", cell: (f) => `${f.provider}:${f.board}` },
    { key: "last", header: "Last collected", cell: (f) => formatDateTime(f.last_collected_at) },
    {
      key: "status",
      header: "Status",
      cell: (f) => (
        <Badge
          tone={
            f.last_status === "ok" ? "success" : f.last_status === "failed" ? "danger" : "neutral"
          }
        >
          {humanize(f.last_status)}
          {f.last_error ? `: ${humanize(f.last_error)}` : ""}
        </Badge>
      ),
    },
    {
      key: "enabled",
      header: "Enabled",
      cell: (f) => (
        <Checkbox
          label="Enabled"
          checked={f.enabled}
          disabled={offline}
          onChange={(e) => update.mutate({ id: f.id, body: { enabled: e.target.checked } })}
        />
      ),
    },
    {
      key: "delete",
      header: "Remove",
      cell: (f) => (
        <Button
          size="icon"
          variant="ghost"
          aria-label={`Remove ${f.company_name}`}
          disabled={offline}
          onClick={() => setDeleting(f)}
        >
          <Trash2 className="h-4 w-4" aria-hidden />
        </Button>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <Panel
        title="Job feeds"
        actions={
          <Button
            size="sm"
            variant="secondary"
            loading={refresh.isPending}
            disabled={offline}
            onClick={() => refresh.mutate(undefined, { onSuccess: (r) => setRunId(r.run_id) })}
          >
            <RefreshCw className="h-4 w-4" aria-hidden />
            Collect now
          </Button>
        }
      >
        <QueryState
          query={feeds}
          isEmpty={(d) => d.length === 0}
          empty={
            <EmptyState
              title="No feeds yet"
              description="Add a company's public job board to collect its postings."
            />
          }
        >
          {(data) => (
            <DataTable caption="Job feeds" columns={columns} rows={data} rowKey={(f) => f.id} />
          )}
        </QueryState>
        {runId && <RunStatus runId={runId} />}
      </Panel>
      <Panel title="Add a feed">
        <AddFeedForm />
      </Panel>
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Remove the ${deleting?.company_name ?? ""} feed?`}
        description="Its jobs stay, but nothing refreshes them, so they are archived after 30 days."
        confirmLabel="Remove feed"
        tone="danger"
        onConfirm={() => remove.mutateAsync(deleting?.id ?? "")}
      />
    </div>
  );
}
