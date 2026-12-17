import { EmptyState, QueryState } from "@/components/feedback/states";
import { PageHeader, Panel, Tabs } from "@/components/common/layout-parts";
import { Pagination } from "@/components/tables/DataTable";
import { Select, toOptions } from "@/components/ui/form";
import { InterviewList } from "@/features/interviews/components/InterviewList";
import { useInterviews } from "@/features/interviews/hooks";
import { useListParams } from "@/hooks/use-list-params";
import { INTERVIEW_TYPES } from "@/lib/constants";

export default function InterviewsPage() {
  const { values, page, setValue, setPage } = useListParams(["view", "interview_type"] as const, {
    view: "upcoming",
  });
  const upcoming = values.view === "upcoming";
  const query = useInterviews({
    page,
    page_size: 20,
    interview_type: values.interview_type,
    upcoming: upcoming ? "true" : undefined,
    sort: upcoming ? "scheduled_at" : "-scheduled_at",
  });
  return (
    <>
      <PageHeader
        title="Interviews"
        description="Add rounds from an application's page. Preparation is generated per interview."
      />
      <Tabs
        label="Interview views"
        value={upcoming ? "upcoming" : "all"}
        onChange={(v) => setValue("view", v === "upcoming" ? "" : "all")}
        tabs={[
          { value: "upcoming", label: "Upcoming" },
          { value: "all", label: "All interviews" },
        ]}
      />
      <Panel>
        <div className="mb-4 max-w-xs">
          <Select
            aria-label="Interview type"
            placeholder="All types"
            options={toOptions(INTERVIEW_TYPES)}
            value={values.interview_type}
            onChange={(e) => setValue("interview_type", e.target.value)}
          />
        </div>
        <QueryState
          query={query}
          isEmpty={(d) => d.items.length === 0}
          empty={
            <EmptyState
              title={upcoming ? "No upcoming interviews" : "No interviews yet"}
              description="Interviews are added to an application."
            />
          }
        >
          {(d) => (
            <>
              <InterviewList interviews={d.items} />
              <Pagination meta={d.meta} onPage={setPage} />
            </>
          )}
        </QueryState>
      </Panel>
    </>
  );
}
