import { Plus, Sparkles } from "lucide-react";
import { useState } from "react";
import { EmptyState, QueryState } from "@/components/feedback/states";
import { PageHeader, Panel, Stat } from "@/components/common/layout-parts";
import { StatusBadge, statusLabel } from "@/components/common/StatusBadge";
import { DataTable, Pagination, type Column } from "@/components/tables/DataTable";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/form";
import { useOverview } from "@/features/dashboard/hooks";
import type { LearningActivity, Roadmap } from "@/features/learning/api";
import { ActivityDialog } from "@/features/learning/components/ActivityDialog";
import {
  useActivities,
  useAdoptItem,
  useGenerateRoadmap,
  useRoadmap,
} from "@/features/learning/hooks";
import { useListParams } from "@/hooks/use-list-params";
import { LEARNING_STATUSES } from "@/lib/constants";
import { errorMessage, isApiError } from "@/lib/errors";
import { formatDate, formatDateTime } from "@/lib/formatters";
import { useIsOffline } from "@/store/network-store";

function RoadmapView({ roadmap }: { roadmap: Roadmap }) {
  const adopt = useAdoptItem();
  const offline = useIsOffline();
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="lg:col-span-2">
        <h3 className="mb-2 text-sm font-semibold">Priorities, in learning order</h3>
        <ol className="flex flex-col gap-2">
          {roadmap.items.map((item, i) => (
            <li
              key={item.skill + item.activity}
              className="rounded-md border border-border p-3 text-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <span className="mr-2 text-muted-foreground">{i + 1}.</span>
                  <span className="font-medium">{item.activity}</span>{" "}
                  <Badge tone="accent">{item.skill}</Badge>
                  {item.estimated_hours !== null && (
                    <span className="ml-2 text-xs text-muted-foreground">
                      ~{item.estimated_hours} h
                    </span>
                  )}
                </div>
                {item.adopted_activity_id ? (
                  <Badge tone="success">Added</Badge>
                ) : (
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={offline}
                    loading={adopt.isPending && adopt.variables?.position === i + 1}
                    onClick={() => adopt.mutate({ roadmapId: roadmap.id, position: i + 1 })}
                  >
                    Add to activities
                  </Button>
                )}
              </div>
              <p className="mt-1 text-muted-foreground">{item.reason}</p>
            </li>
          ))}
        </ol>
        <p className="mt-2 text-xs text-muted-foreground">
          Generated {formatDateTime(roadmap.created_at)} by the AI from your skill gaps.
        </p>
      </div>
      <div>
        <h3 className="mb-2 text-sm font-semibold">Skill gaps in open jobs</h3>
        <ul className="flex flex-col gap-1 text-sm">
          {roadmap.gaps.map((g) => (
            <li key={g.skill} className="flex justify-between">
              <span>{g.skill}</span>
              <span className="text-muted-foreground tabular-nums">
                {g.jobs} job{g.jobs === 1 ? "" : "s"}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function RoadmapPanel() {
  const query = useRoadmap();
  const generate = useGenerateRoadmap();
  const offline = useIsOffline();
  const noGaps = isApiError(generate.error) && generate.error.code === "CONFLICT";
  return (
    <Panel
      title="Learning roadmap"
      actions={
        <Button
          size="sm"
          variant="secondary"
          loading={generate.isPending}
          disabled={offline}
          onClick={() => generate.mutate()}
        >
          <Sparkles className="h-4 w-4" aria-hidden />
          {query.data ? "Regenerate" : "Generate"}
        </Button>
      }
    >
      {noGaps && (
        <p role="status" className="mb-3 text-sm text-muted-foreground">
          No skill gaps found in your scored open jobs, so there is nothing to plan. (
          {errorMessage(generate.error)})
        </p>
      )}
      <QueryState
        query={query}
        isEmpty={(d) => d === null}
        empty={
          <EmptyState
            title="No roadmap yet"
            description="Generate one from the skills your scored open jobs ask for and you don't have yet."
          />
        }
      >
        {(r) => (r ? <RoadmapView roadmap={r} /> : null)}
      </QueryState>
    </Panel>
  );
}

export default function LearningPage() {
  const { values, page, setValue, setPage } = useListParams(["status", "sort"] as const, {
    sort: "-updated_at",
  });
  const query = useActivities({ page, page_size: 20, ...values });
  const overview = useOverview();
  const offline = useIsOffline();
  const [editing, setEditing] = useState<LearningActivity | null | undefined>(undefined);
  const learning = overview.data?.learning;

  const columns: Column<LearningActivity>[] = [
    {
      key: "activity",
      header: "Activity",
      cell: (a) => <span className="font-medium">{a.activity}</span>,
    },
    { key: "skill", header: "Skill", cell: (a) => a.skill?.name ?? "—" },
    {
      key: "status",
      header: "Status",
      cell: (a) => <StatusBadge domain="learning" value={a.status} />,
    },
    { key: "hours", header: "Hours", cell: (a) => a.hours_spent, className: "tabular-nums" },
    { key: "done", header: "Completed", cell: (a) => formatDate(a.completed_at) },
    {
      key: "edit",
      header: "Progress",
      cell: (a) => (
        <Button size="sm" variant="ghost" disabled={offline} onClick={() => setEditing(a)}>
          Update
        </Button>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Learning"
        description="Close the skill gaps your target jobs ask for."
        actions={
          <Button onClick={() => setEditing(null)} disabled={offline}>
            <Plus className="h-4 w-4" aria-hidden />
            Add activity
          </Button>
        }
      />
      <div className="flex flex-col gap-4">
        {learning && (
          <Panel>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
              <Stat label="Hours spent" value={learning.hours_total} />
              {LEARNING_STATUSES.map((s) => (
                <Stat
                  key={s}
                  label={statusLabel("learning", s)}
                  value={learning.by_status[s] ?? 0}
                />
              ))}
            </div>
          </Panel>
        )}
        <RoadmapPanel />
        <Panel title="Activities">
          <div className="mb-4 grid max-w-md gap-2 sm:grid-cols-2">
            <Select
              aria-label="Status"
              placeholder="All statuses"
              options={LEARNING_STATUSES.map((s) => ({
                value: s,
                label: statusLabel("learning", s),
              }))}
              value={values.status}
              onChange={(e) => setValue("status", e.target.value)}
            />
            <Select
              aria-label="Sort"
              options={[
                { value: "-updated_at", label: "Recently updated" },
                { value: "-hours_spent", label: "Most hours" },
                { value: "-completed_at", label: "Recently completed" },
                { value: "activity", label: "A–Z" },
              ]}
              value={values.sort}
              onChange={(e) => setValue("sort", e.target.value)}
            />
          </div>
          <QueryState
            query={query}
            isEmpty={(d) => d.items.length === 0}
            empty={
              <EmptyState
                title="No learning activities"
                description="Add one, or adopt an item from the roadmap."
              />
            }
          >
            {(d) => (
              <>
                <DataTable
                  caption="Learning activities"
                  columns={columns}
                  rows={d.items}
                  rowKey={(a) => a.id}
                />
                <Pagination meta={d.meta} onPage={setPage} />
              </>
            )}
          </QueryState>
        </Panel>
      </div>
      <ActivityDialog
        open={editing !== undefined}
        onOpenChange={(o) => !o && setEditing(undefined)}
        activity={editing ?? null}
      />
    </>
  );
}
