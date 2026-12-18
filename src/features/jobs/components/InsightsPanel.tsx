/** Market insights over open jobs, exactly as the backend reports them. */
import { QueryState } from "@/components/feedback/states";
import { Panel, Stat } from "@/components/common/layout-parts";
import { CountBarChart } from "@/components/charts/ChartContainer";
import type { NamedCount } from "@/features/jobs/api";
import { useMarketInsights } from "@/features/jobs/hooks";

function TopList({ title, items }: { title: string; items: NamedCount[] }) {
  return (
    <Panel title={title}>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">No data yet.</p>
      ) : (
        <ol className="flex flex-col gap-1 text-sm">
          {items.map((i) => (
            <li key={i.name} className="flex justify-between gap-2">
              <span className="truncate">{i.name}</span>
              <span className="tabular-nums text-muted-foreground">{i.jobs}</span>
            </li>
          ))}
        </ol>
      )}
    </Panel>
  );
}

export function InsightsPanel() {
  const query = useMarketInsights();
  return (
    <QueryState query={query}>
      {(d) => (
        <div className="flex flex-col gap-4">
          <Panel>
            <div className="grid grid-cols-2 gap-4">
              <Stat label="Open jobs" value={d.open_jobs} />
              <Stat label="New in the last 7 days" value={d.new_last_7_days} />
            </div>
          </Panel>
          <Panel title="Most requested skills">
            <CountBarChart
              title="Most requested skills"
              data={d.top_skills.map((s) => ({ name: s.name, value: s.jobs }))}
            />
          </Panel>
          <div className="grid gap-4 md:grid-cols-3">
            <TopList title="Top locations" items={d.top_locations} />
            <TopList title="Top companies" items={d.top_companies} />
            <TopList title="By source" items={d.by_source} />
          </div>
        </div>
      )}
    </QueryState>
  );
}
