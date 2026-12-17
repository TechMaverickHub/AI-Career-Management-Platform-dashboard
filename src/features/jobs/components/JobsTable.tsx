import { Link } from "react-router";
import { ScoreIndicator } from "@/components/common/layout-parts";
import { StatusBadge } from "@/components/common/StatusBadge";
import { DataTable, type Column } from "@/components/tables/DataTable";
import type { JobSummary } from "@/features/jobs/api";
import { formatDate, formatExperienceRange, formatSalaryRange } from "@/lib/formatters";

const columns: Column<JobSummary>[] = [
  {
    key: "role",
    header: "Role",
    cell: (j) => (
      <Link
        to={`/jobs/${j.id}`}
        className="font-medium text-foreground hover:text-accent hover:underline"
      >
        {j.title}
      </Link>
    ),
  },
  { key: "company", header: "Company", cell: (j) => j.company.name },
  { key: "location", header: "Location", cell: (j) => j.location ?? "—" },
  {
    key: "experience",
    header: "Experience",
    cell: (j) => formatExperienceRange(j.experience_min, j.experience_max),
    mobile: false,
  },
  {
    key: "salary",
    header: "Salary",
    cell: (j) => formatSalaryRange(j.salary_min, j.salary_max, j.salary_type),
    mobile: false,
  },
  {
    key: "published",
    header: "Published",
    cell: (j) => formatDate(j.published_at ?? j.collected_at),
  },
  { key: "score", header: "Match", cell: (j) => <ScoreIndicator score={j.match_score} /> },
  { key: "status", header: "Status", cell: (j) => <StatusBadge domain="job" value={j.status} /> },
];

export function JobsTable({ jobs }: { jobs: JobSummary[] }) {
  return <DataTable caption="Jobs" columns={columns} rows={jobs} rowKey={(j) => j.id} />;
}
