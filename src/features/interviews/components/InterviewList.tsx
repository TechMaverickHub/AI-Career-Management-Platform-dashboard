import { useState } from "react";
import { Link } from "react-router";
import { DataTable, type Column } from "@/components/tables/DataTable";
import { Badge } from "@/components/ui/badge";
import type { Interview } from "@/features/interviews/api";
import { formatDateTime, humanize } from "@/lib/formatters";

export function InterviewList({
  interviews,
  showApplication = true,
}: {
  interviews: Interview[];
  showApplication?: boolean;
}) {
  // Captured once per mount so the "Upcoming" badge is stable across re-renders.
  const [now] = useState(() => Date.now());
  const columns: Column<Interview>[] = [
    {
      key: "round",
      header: "Round",
      cell: (i) => (
        <Link to={`/interviews/${i.id}`} className="font-medium hover:text-accent hover:underline">
          Round {i.round}
        </Link>
      ),
    },
    { key: "type", header: "Type", cell: (i) => humanize(i.interview_type) },
    ...(showApplication
      ? [
          {
            key: "app",
            header: "Role",
            cell: (i: Interview) => `${i.application.role} · ${i.application.company.name}`,
          },
        ]
      : []),
    {
      key: "when",
      header: "When",
      cell: (i) => (
        <span className="inline-flex items-center gap-1.5">
          {formatDateTime(i.scheduled_at)}
          {i.scheduled_at && new Date(i.scheduled_at).getTime() >= now && (
            <Badge tone="accent">Upcoming</Badge>
          )}
        </span>
      ),
    },
  ];
  return (
    <DataTable caption="Interviews" columns={columns} rows={interviews} rowKey={(i) => i.id} />
  );
}
