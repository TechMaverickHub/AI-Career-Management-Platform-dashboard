import { FilePlus2 } from "lucide-react";
import { useState } from "react";
import { EmptyState, QueryState } from "@/components/feedback/states";
import { PageHeader, Panel, Tabs } from "@/components/common/layout-parts";
import { SearchInput } from "@/components/forms/SearchInput";
import { Pagination } from "@/components/tables/DataTable";
import { Button } from "@/components/ui/button";
import { Select, toOptions } from "@/components/ui/form";
import { FeedsPanel } from "@/features/jobs/components/FeedsPanel";
import { ImportJobDialog } from "@/features/jobs/components/ImportJobDialog";
import { InsightsPanel } from "@/features/jobs/components/InsightsPanel";
import { JobsTable } from "@/features/jobs/components/JobsTable";
import { useJobRecommendations, useJobs } from "@/features/jobs/hooks";
import { useListParams } from "@/hooks/use-list-params";
import { JOB_STATUSES } from "@/lib/constants";
import { useIsOffline } from "@/store/network-store";

type Tab = "all" | "recommended" | "insights" | "feeds";

const SORTS = [
  { value: "-collected_at", label: "Newest collected" },
  { value: "-published_at", label: "Newest published" },
  { value: "-match_score", label: "Best match" },
  { value: "title", label: "Title A–Z" },
];
const SCORES = [
  { value: "80", label: "80+ (strong)" },
  { value: "60", label: "60+ (suitable)" },
  { value: "40", label: "40+" },
];

function AllJobs() {
  const { values, page, setValue, setPage } = useListParams(
    ["q", "company", "location", "status", "min_score", "sort"] as const,
    { sort: "-collected_at" },
  );
  const query = useJobs({ page, page_size: 20, ...values });
  return (
    <Panel>
      <div className="mb-4 grid gap-2 sm:grid-cols-3 lg:grid-cols-6">
        <SearchInput
          label="Search role or description"
          value={values.q}
          onChange={(v) => setValue("q", v)}
        />
        <SearchInput
          label="Company"
          value={values.company}
          onChange={(v) => setValue("company", v)}
        />
        <SearchInput
          label="Location"
          value={values.location}
          onChange={(v) => setValue("location", v)}
        />
        <Select
          aria-label="Status"
          placeholder="Any status"
          options={toOptions(JOB_STATUSES)}
          value={values.status}
          onChange={(e) => setValue("status", e.target.value)}
        />
        <Select
          aria-label="Minimum match score"
          placeholder="Any score"
          options={SCORES}
          value={values.min_score}
          onChange={(e) => setValue("min_score", e.target.value)}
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
            title="No jobs match"
            description="Change the filters, import a job description or add a job feed."
          />
        }
      >
        {(data) => (
          <>
            <JobsTable jobs={data.items} />
            <Pagination meta={data.meta} onPage={setPage} />
          </>
        )}
      </QueryState>
    </Panel>
  );
}

function Recommended() {
  const [page, setPage] = useState(1);
  const query = useJobRecommendations(page);
  return (
    <Panel>
      <p className="mb-3 text-sm text-muted-foreground">
        Open jobs whose latest score is 60 or more, best first. Only evaluated jobs appear.
      </p>
      <QueryState
        query={query}
        isEmpty={(d) => d.items.length === 0}
        empty={
          <EmptyState
            title="No recommendations yet"
            description="Evaluate jobs to score them against your profile."
          />
        }
      >
        {(data) => (
          <>
            <JobsTable jobs={data.items} />
            <Pagination meta={data.meta} onPage={setPage} />
          </>
        )}
      </QueryState>
    </Panel>
  );
}

export default function JobsPage() {
  const [tab, setTab] = useState<Tab>("all");
  const [importing, setImporting] = useState(false);
  const offline = useIsOffline();
  return (
    <>
      <PageHeader
        title="Jobs"
        description="Scores come from the backend's deterministic matching; the AI only explains them."
        actions={
          <Button onClick={() => setImporting(true)} disabled={offline}>
            <FilePlus2 className="h-4 w-4" aria-hidden />
            Import job
          </Button>
        }
      />
      <Tabs
        label="Job views"
        value={tab}
        onChange={setTab}
        tabs={[
          { value: "all", label: "All jobs" },
          { value: "recommended", label: "Recommended" },
          { value: "insights", label: "Market insights" },
          { value: "feeds", label: "Sources" },
        ]}
      />
      {tab === "all" && <AllJobs />}
      {tab === "recommended" && <Recommended />}
      {tab === "insights" && <InsightsPanel />}
      {tab === "feeds" && <FeedsPanel />}
      <ImportJobDialog open={importing} onOpenChange={setImporting} />
    </>
  );
}
