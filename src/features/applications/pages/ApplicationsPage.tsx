import { Plus } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { EmptyState, QueryState } from "@/components/feedback/states";
import { PageHeader, Panel, Tabs } from "@/components/common/layout-parts";
import { StatusBadge, statusLabel } from "@/components/common/StatusBadge";
import { SearchInput } from "@/components/forms/SearchInput";
import { DataTable, Pagination, type Column } from "@/components/tables/DataTable";
import { Button } from "@/components/ui/button";
import { Checkbox, Select } from "@/components/ui/form";
import type { Application } from "@/features/applications/api";
import { ApplicationBoard } from "@/features/applications/components/ApplicationBoard";
import { CreateApplicationDialog } from "@/features/applications/components/CreateApplicationDialog";
import { useApplications } from "@/features/applications/hooks";
import { useListParams } from "@/hooks/use-list-params";
import { APPLICATION_STATUSES } from "@/lib/constants";
import { formatDate, formatRelative } from "@/lib/formatters";
import { useIsOffline } from "@/store/network-store";

const SORTS = [
  { value: "-updated_at", label: "Recently updated" },
  { value: "-application_date", label: "Newest applied" },
  { value: "next_follow_up", label: "Next follow-up" },
  { value: "role", label: "Role A–Z" },
];

const columns: Column<Application>[] = [
  {
    key: "role",
    header: "Role",
    cell: (a) => (
      <Link to={`/applications/${a.id}`} className="font-medium hover:text-accent hover:underline">
        {a.role}
      </Link>
    ),
  },
  { key: "company", header: "Company", cell: (a) => a.company.name },
  {
    key: "status",
    header: "Status",
    cell: (a) => <StatusBadge domain="application" value={a.status} />,
  },
  { key: "applied", header: "Applied", cell: (a) => formatDate(a.application_date) },
  { key: "follow", header: "Next follow-up", cell: (a) => formatDate(a.next_follow_up) },
  { key: "updated", header: "Updated", cell: (a) => formatRelative(a.updated_at), mobile: false },
];

export default function ApplicationsPage() {
  const [view, setView] = useState<"table" | "board">("table");
  const [creating, setCreating] = useState(false);
  const offline = useIsOffline();
  const { values, page, setValue, setPage } = useListParams(
    ["status", "company", "follow_up_due", "sort"] as const,
    { sort: "-updated_at" },
  );
  // The board shows every stage, so it ignores the status filter and loads up to 100 items.
  const params =
    view === "board"
      ? { page: 1, page_size: 100, company: values.company, sort: values.sort }
      : { page, page_size: 20, ...values };
  const query = useApplications(params);

  return (
    <>
      <PageHeader
        title="Applications"
        description="Track where each application stands. Nothing here is submitted for you."
        actions={
          <Button onClick={() => setCreating(true)} disabled={offline}>
            <Plus className="h-4 w-4" aria-hidden />
            Add application
          </Button>
        }
      />
      <Tabs
        label="Application views"
        value={view}
        onChange={setView}
        tabs={[
          { value: "table", label: "Table" },
          { value: "board", label: "Board" },
        ]}
      />
      <Panel>
        <div className="mb-4 grid items-center gap-2 sm:grid-cols-4">
          <SearchInput
            label="Company"
            value={values.company}
            onChange={(v) => setValue("company", v)}
          />
          {view === "table" && (
            <Select
              aria-label="Status"
              placeholder="All statuses"
              options={APPLICATION_STATUSES.map((s) => ({
                value: s,
                label: statusLabel("application", s),
              }))}
              value={values.status}
              onChange={(e) => setValue("status", e.target.value)}
            />
          )}
          <Select
            aria-label="Sort"
            options={SORTS}
            value={values.sort}
            onChange={(e) => setValue("sort", e.target.value)}
          />
          {view === "table" && (
            <Checkbox
              label="Follow-up due"
              checked={values.follow_up_due === "true"}
              onChange={(e) => setValue("follow_up_due", e.target.checked ? "true" : "")}
            />
          )}
        </div>
        <QueryState
          query={query}
          isEmpty={(d) => d.items.length === 0}
          empty={
            <EmptyState title="No applications" description="Add one here or from a job's page." />
          }
        >
          {(data) =>
            view === "board" ? (
              <ApplicationBoard applications={data.items} />
            ) : (
              <>
                <DataTable
                  caption="Applications"
                  columns={columns}
                  rows={data.items}
                  rowKey={(a) => a.id}
                />
                <Pagination meta={data.meta} onPage={setPage} />
              </>
            )
          }
        </QueryState>
      </Panel>
      <CreateApplicationDialog open={creating} onOpenChange={setCreating} />
    </>
  );
}
