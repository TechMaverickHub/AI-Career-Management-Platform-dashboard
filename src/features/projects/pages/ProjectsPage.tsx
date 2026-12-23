import { FileUp, Plus } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { EmptyState, QueryState } from "@/components/feedback/states";
import { PageHeader, Panel } from "@/components/common/layout-parts";
import { SearchInput } from "@/components/forms/SearchInput";
import { DataTable, Pagination, type Column } from "@/components/tables/DataTable";
import { Button } from "@/components/ui/button";
import type { Project } from "@/features/projects/api";
import { ImportProjectsDialog } from "@/features/projects/components/ImportProjectsDialog";
import { ProjectFormDialog } from "@/features/projects/components/ProjectFormDialog";
import { useProjects } from "@/features/projects/hooks";
import { useListParams } from "@/hooks/use-list-params";
import { useIsOffline } from "@/store/network-store";

const COLUMNS: Column<Project>[] = [
  {
    key: "name",
    header: "Name",
    cell: (p) => (
      <Link to={`/projects/${p.id}`} className="font-medium text-accent hover:underline">
        {p.name}
      </Link>
    ),
  },
  { key: "role", header: "Role", cell: (p) => p.role ?? "—" },
  { key: "period", header: "Period", cell: (p) => p.period ?? "—" },
  { key: "tech", header: "Tech stack", cell: (p) => p.tech_stack.join(", ") || "—" },
];

export default function ProjectsPage() {
  const { values, page, setValue, setPage } = useListParams(["q"] as const);
  const query = useProjects({ page, page_size: 20, q: values.q });
  const navigate = useNavigate();
  const offline = useIsOffline();
  const [dialog, setDialog] = useState<"add" | "import" | null>(null);
  const close = () => setDialog(null);
  return (
    <>
      <PageHeader
        title="Projects"
        description="Keep your projects and practise the questions they invite."
        actions={
          <>
            <Button variant="secondary" disabled={offline} onClick={() => setDialog("import")}>
              <FileUp className="h-4 w-4" aria-hidden />
              Import from resume
            </Button>
            <Button disabled={offline} onClick={() => setDialog("add")}>
              <Plus className="h-4 w-4" aria-hidden />
              Add project
            </Button>
          </>
        }
      />
      <Panel>
        <div className="mb-4 max-w-xs">
          <SearchInput
            label="Search projects"
            value={values.q}
            onChange={(v) => setValue("q", v)}
          />
        </div>
        <QueryState
          query={query}
          isEmpty={(d) => d.meta.total === 0}
          empty={
            <EmptyState
              title={values.q ? "No projects match" : "No projects yet"}
              description="Add one by hand or import from your resume."
            />
          }
        >
          {(d) => (
            <>
              <DataTable
                columns={COLUMNS}
                rows={d.items}
                rowKey={(p) => p.id}
                caption="Projects"
                onRowClick={(p) => void navigate(`/projects/${p.id}`)}
              />
              <Pagination meta={d.meta} onPage={setPage} />
            </>
          )}
        </QueryState>
      </Panel>
      {dialog === "add" && <ProjectFormDialog project={null} onClose={close} />}
      {dialog === "import" && <ImportProjectsDialog onClose={close} />}
    </>
  );
}
