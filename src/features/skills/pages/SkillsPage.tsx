import { FileUp, Plus } from "lucide-react";
import { useState } from "react";
import { EmptyState, QueryState } from "@/components/feedback/states";
import { PageHeader, Panel } from "@/components/common/layout-parts";
import { StatusBadge } from "@/components/common/StatusBadge";
import { DataTable, Pagination, type Column } from "@/components/tables/DataTable";
import { Button } from "@/components/ui/button";
import { SearchInput } from "@/components/forms/SearchInput";
import { Select, toOptions } from "@/components/ui/form";
import type { Skill } from "@/features/skills/api";
import { ResumeImportDialog } from "@/features/skills/components/ResumeImportDialog";
import { SkillDialog, VerifyDialog } from "@/features/skills/components/SkillDialogs";
import { useSkills } from "@/features/skills/hooks";
import { useListParams } from "@/hooks/use-list-params";
import { VERIFICATION_STATUSES } from "@/lib/constants";
import { formatDate, humanize } from "@/lib/formatters";
import { useIsOffline } from "@/store/network-store";

const SORTS = [
  { value: "name", label: "Name" },
  { value: "-updated_at", label: "Recently updated" },
  { value: "-evidence_count", label: "Most evidence" },
];

export default function SkillsPage() {
  const { values, page, setValue, setPage } = useListParams(
    ["q", "verification_status", "category", "sort"] as const,
    { sort: "name" },
  );
  const query = useSkills({ page, page_size: 20, ...values });
  const offline = useIsOffline();
  const [editing, setEditing] = useState<Skill | null | undefined>(undefined);
  const [verifying, setVerifying] = useState<Skill | null>(null);
  const [importing, setImporting] = useState(false);

  const columns: Column<Skill>[] = [
    { key: "name", header: "Skill", cell: (s) => <span className="font-medium">{s.name}</span> },
    { key: "category", header: "Category", cell: (s) => s.category ?? "—" },
    { key: "proficiency", header: "Proficiency", cell: (s) => humanize(s.proficiency) },
    {
      key: "status",
      header: "Status",
      cell: (s) => <StatusBadge domain="verification" value={s.verification_status} />,
    },
    {
      key: "evidence",
      header: "Evidence",
      cell: (s) => s.evidence_count,
      className: "tabular-nums",
    },
    { key: "assessed", header: "Last assessed", cell: (s) => formatDate(s.last_assessed_at) },
    {
      key: "actions",
      header: "Actions",
      cell: (s) => (
        <div className="flex gap-1">
          <Button size="sm" variant="ghost" disabled={offline} onClick={() => setEditing(s)}>
            Edit
          </Button>
          <Button size="sm" variant="secondary" disabled={offline} onClick={() => setVerifying(s)}>
            {s.verification_status === "verified" ? "Add evidence" : "Verify"}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Skills"
        description="Verified skills are backed by evidence. Learning skills are still in progress."
        actions={
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setImporting(true)} disabled={offline}>
              <FileUp className="h-4 w-4" aria-hidden />
              Import from resume
            </Button>
            <Button onClick={() => setEditing(null)} disabled={offline}>
              <Plus className="h-4 w-4" aria-hidden />
              Add skill
            </Button>
          </div>
        }
      />
      <Panel>
        <div className="mb-4 grid gap-2 sm:grid-cols-4">
          <SearchInput label="Search skills" value={values.q} onChange={(v) => setValue("q", v)} />
          <Select
            aria-label="Verification status"
            placeholder="All statuses"
            options={toOptions(VERIFICATION_STATUSES, { unverified: "Learning / unverified" })}
            value={values.verification_status}
            onChange={(e) => setValue("verification_status", e.target.value)}
          />
          <SearchInput
            label="Category"
            value={values.category}
            onChange={(v) => setValue("category", v)}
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
              title="No skills found"
              description="Add skills to track your verified and learning skills."
            />
          }
        >
          {(data) => (
            <>
              <DataTable
                caption="Skills"
                columns={columns}
                rows={data.items}
                rowKey={(s) => s.id}
              />
              <Pagination meta={data.meta} onPage={setPage} />
            </>
          )}
        </QueryState>
      </Panel>
      <SkillDialog
        open={editing !== undefined}
        onOpenChange={(o) => !o && setEditing(undefined)}
        skill={editing ?? null}
      />
      <ResumeImportDialog open={importing} onOpenChange={setImporting} />
      <VerifyDialog skill={verifying} onOpenChange={(o) => !o && setVerifying(null)} />
    </>
  );
}
