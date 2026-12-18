/** Snapshot list with a field-by-field comparison of two versions (salaries are never stored). */
import { useState } from "react";
import { EmptyState, QueryState } from "@/components/feedback/states";
import { Panel } from "@/components/common/layout-parts";
import { Pagination } from "@/components/tables/DataTable";
import { Badge } from "@/components/ui/badge";
import { Field, Select } from "@/components/ui/form";
import type { ProfileSnapshot } from "@/features/career-profile/api";
import { useSnapshots } from "@/features/career-profile/hooks";
import { formatDateTime, humanize } from "@/lib/formatters";

const FIELDS = [
  ["target_roles", "Target roles"],
  ["experience_years", "Experience (years)"],
  ["preferred_locations", "Locations"],
  ["preferred_company_types", "Company types"],
  ["career_goals", "Career goals"],
] as const;

function show(value: unknown): string {
  if (Array.isArray(value)) return value.length ? value.join(", ") : "—";
  if (value === null || value === undefined || value === "") return "—";
  return String(value);
}

export function SnapshotCompare({
  older,
  newer,
}: {
  older: ProfileSnapshot;
  newer: ProfileSnapshot;
}) {
  return (
    <table className="w-full text-sm">
      <caption className="sr-only">
        Comparison of version {older.profile_version} and {newer.profile_version}
      </caption>
      <thead>
        <tr className="border-b border-border text-left text-xs text-muted-foreground">
          <th scope="col" className="py-2 pr-3 font-medium">
            Field
          </th>
          <th scope="col" className="py-2 pr-3 font-medium">
            v{older.profile_version}
          </th>
          <th scope="col" className="py-2 font-medium">
            v{newer.profile_version}
          </th>
        </tr>
      </thead>
      <tbody>
        {FIELDS.map(([key, label]) => {
          const a = show(older.sanitized_content[key]);
          const b = show(newer.sanitized_content[key]);
          const changed = a !== b;
          return (
            <tr key={key} className="border-b border-border last:border-0 align-top">
              <th scope="row" className="py-2 pr-3 font-medium">
                {label} {changed && <Badge tone="warning">Changed</Badge>}
              </th>
              <td className="py-2 pr-3 whitespace-pre-wrap text-muted-foreground">{a}</td>
              <td className="py-2 whitespace-pre-wrap">{b}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export function SnapshotHistory() {
  const [page, setPage] = useState(1);
  const query = useSnapshots(page);
  const [leftId, setLeftId] = useState("");
  const [rightId, setRightId] = useState("");

  return (
    <QueryState
      query={query}
      isEmpty={(d) => d.items.length === 0}
      empty={
        <EmptyState
          title="No snapshots yet"
          description="A snapshot is saved each time the profile changes."
        />
      }
    >
      {(data) => {
        const options = data.items.map((s) => ({
          value: s.id,
          label: `v${s.profile_version} · ${humanize(s.source)} · ${formatDateTime(s.captured_at)}`,
        }));
        const left = data.items.find((s) => s.id === (leftId || data.items[1]?.id));
        const right = data.items.find((s) => s.id === (rightId || data.items[0]?.id));
        return (
          <div className="flex flex-col gap-4">
            <Panel title="Compare versions">
              <div className="mb-4 grid gap-3 sm:grid-cols-2">
                <Field label="Older version">
                  {(p) => (
                    <Select
                      {...p}
                      options={options}
                      value={left?.id ?? ""}
                      onChange={(e) => setLeftId(e.target.value)}
                    />
                  )}
                </Field>
                <Field label="Newer version">
                  {(p) => (
                    <Select
                      {...p}
                      options={options}
                      value={right?.id ?? ""}
                      onChange={(e) => setRightId(e.target.value)}
                    />
                  )}
                </Field>
              </div>
              {left && right && left.id !== right.id ? (
                <SnapshotCompare older={left} newer={right} />
              ) : (
                <p className="text-sm text-muted-foreground">
                  Choose two different versions to compare.
                </p>
              )}
            </Panel>
            <Panel title="History">
              <ul className="flex flex-col divide-y divide-border">
                {data.items.map((s) => (
                  <li key={s.id} className="flex items-center justify-between py-2 text-sm">
                    <span className="font-medium">Version {s.profile_version}</span>
                    <span className="flex items-center gap-2 text-muted-foreground">
                      <Badge>{humanize(s.source)}</Badge>
                      {formatDateTime(s.captured_at)}
                    </span>
                  </li>
                ))}
              </ul>
              <Pagination meta={data.meta} onPage={setPage} />
            </Panel>
          </div>
        );
      }}
    </QueryState>
  );
}
