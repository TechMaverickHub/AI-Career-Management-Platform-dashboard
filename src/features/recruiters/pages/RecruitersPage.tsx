import { Plus } from "lucide-react";
import { useState } from "react";
import { EmptyState, QueryState } from "@/components/feedback/states";
import { PageHeader, Panel } from "@/components/common/layout-parts";
import { SearchInput } from "@/components/forms/SearchInput";
import { DataTable, Pagination, type Column } from "@/components/tables/DataTable";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/form";
import type { Recruiter } from "@/features/recruiters/api";
import { RecruiterDialog } from "@/features/recruiters/components/RecruiterDialog";
import { RecruiterDrawer } from "@/features/recruiters/components/RecruiterDrawer";
import { useRecruiters } from "@/features/recruiters/hooks";
import { useListParams } from "@/hooks/use-list-params";
import { formatRelative } from "@/lib/formatters";
import { useIsOffline } from "@/store/network-store";

const SORTS = [
  { value: "-last_contacted_at", label: "Recently contacted" },
  { value: "name", label: "Name A–Z" },
  { value: "-updated_at", label: "Recently updated" },
];

export default function RecruitersPage() {
  const { values, page, setValue, setPage } = useListParams(["q", "company", "sort"] as const, {
    sort: "-last_contacted_at",
  });
  const query = useRecruiters({ page, page_size: 20, ...values });
  const offline = useIsOffline();
  const [openId, setOpenId] = useState<string | null>(null);
  const [editing, setEditing] = useState<Recruiter | null | undefined>(undefined);
  // The drawer reads the row from the current list (there is no single-recruiter endpoint).
  const open = query.data?.items.find((r) => r.id === openId) ?? null;

  const columns: Column<Recruiter>[] = [
    {
      key: "name",
      header: "Recruiter",
      cell: (r) => (
        <button
          type="button"
          className="cursor-pointer font-medium hover:text-accent hover:underline"
          onClick={() => setOpenId(r.id)}
        >
          {r.name}
        </button>
      ),
    },
    { key: "company", header: "Company", cell: (r) => r.company?.name ?? "—" },
    {
      key: "last",
      header: "Last interaction",
      cell: (r) => (r.last_contacted_at ? formatRelative(r.last_contacted_at) : "Never"),
    },
  ];

  return (
    <>
      <PageHeader
        title="Recruiters"
        description="Your recruiter contacts and conversations. Nothing here messages anyone."
        actions={
          <Button onClick={() => setEditing(null)} disabled={offline}>
            <Plus className="h-4 w-4" aria-hidden />
            Add recruiter
          </Button>
        }
      />
      <Panel>
        <div className="mb-4 grid gap-2 sm:grid-cols-3">
          <SearchInput label="Search by name" value={values.q} onChange={(v) => setValue("q", v)} />
          <SearchInput
            label="Company"
            value={values.company}
            onChange={(v) => setValue("company", v)}
          />
          <Select
            aria-label="Sort"
            options={SORTS}
            value={values.sort}
            onChange={(e) => setValue("sort", e.target.value)}
          />
        </div>
        <QueryState
          query={query}
          isEmpty={(d) => d.items.length === 0}
          empty={
            <EmptyState
              title="No recruiters yet"
              description="Add recruiters to keep track of conversations and follow-ups."
            />
          }
        >
          {(d) => (
            <>
              <DataTable
                caption="Recruiters"
                columns={columns}
                rows={d.items}
                rowKey={(r) => r.id}
              />
              <Pagination meta={d.meta} onPage={setPage} />
            </>
          )}
        </QueryState>
      </Panel>
      <RecruiterDrawer
        key={open?.id}
        recruiter={open}
        onClose={() => setOpenId(null)}
        onEdit={(r) => setEditing(r)}
      />
      <RecruiterDialog
        open={editing !== undefined}
        onOpenChange={(o) => !o && setEditing(undefined)}
        recruiter={editing ?? null}
      />
    </>
  );
}
