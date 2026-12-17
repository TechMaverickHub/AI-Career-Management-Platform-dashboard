import { RefreshCw } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { EmptyState, QueryState } from "@/components/feedback/states";
import { PageHeader, Panel, ProgressBar, Stat, Tabs } from "@/components/common/layout-parts";
import { statusLabel } from "@/components/common/StatusBadge";
import { Pagination } from "@/components/tables/DataTable";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, toOptions } from "@/components/ui/form";
import { useOverview } from "@/features/dashboard/hooks";
import { SECTION_LABELS } from "@/features/profile-optimizer/api";
import { RecommendationCard } from "@/features/profile-optimizer/components/RecommendationCard";
import { RecommendationDrawer } from "@/features/profile-optimizer/components/RecommendationDrawer";
import { UpdateQueue } from "@/features/profile-optimizer/components/UpdateQueue";
import { useEvaluateProfile, useRecommendations } from "@/features/profile-optimizer/hooks";
import { useListParams } from "@/hooks/use-list-params";
import { RECOMMENDATION_SECTIONS, RECOMMENDATION_STATUSES } from "@/lib/constants";
import { formatDateTime, humanize } from "@/lib/formatters";
import { useIsOffline } from "@/store/network-store";

function HealthPanel() {
  const overview = useOverview();
  const pending = useRecommendations({ page: 1, page_size: 1, status: "pending" });
  const latest = useRecommendations({ page: 1, page_size: 1 });
  const profile = overview.data?.profile;
  return (
    <Panel title="Profile health">
      <div className="grid gap-4 sm:grid-cols-4">
        <div className="flex flex-col gap-2">
          <Stat label="Completeness" value={profile ? `${profile.completeness_percent}%` : "—"} />
          {profile && (
            <ProgressBar value={profile.completeness_percent} label="Profile completeness" />
          )}
        </div>
        <Stat label="Pending suggestions" value={pending.data?.meta.total ?? "—"} />
        <Stat
          label="Latest suggestion"
          value={
            <span className="text-sm">{formatDateTime(latest.data?.items[0]?.created_at)}</span>
          }
        />
        <Stat
          label="Last profile change"
          value={<span className="text-sm">{formatDateTime(profile?.updated_at)}</span>}
        />
      </div>
      {profile && profile.missing_fields.length > 0 && (
        <p className="mt-4 text-sm">
          <span className="text-muted-foreground">Missing: </span>
          {profile.missing_fields.map((f) => (
            <Badge key={f} tone="warning" className="mr-1">
              {humanize(f)}
            </Badge>
          ))}
          <Link to="/career-profile" className="text-accent hover:underline">
            Complete your profile
          </Link>
        </p>
      )}
    </Panel>
  );
}

function Suggestions() {
  const { values, page, setValue, setPage } = useListParams(["status", "section"] as const, {
    status: "pending",
  });
  // "all" is explicit in the URL because an empty value falls back to the default (pending).
  const status = values.status === "all" ? "" : values.status;
  const query = useRecommendations({ page, page_size: 10, section: values.section, status });
  const [openId, setOpenId] = useState<string | null>(null);
  const statusOptions = [
    { value: "all", label: "All statuses" },
    ...toOptions(
      RECOMMENDATION_STATUSES,
      Object.fromEntries(RECOMMENDATION_STATUSES.map((s) => [s, statusLabel("recommendation", s)])),
    ),
  ];
  return (
    <>
      <div className="mb-3 grid max-w-md gap-2 sm:grid-cols-2">
        <Select
          aria-label="Status"
          options={statusOptions}
          value={values.status}
          onChange={(e) => setValue("status", e.target.value)}
        />
        <Select
          aria-label="Section"
          placeholder="All sections"
          options={toOptions(RECOMMENDATION_SECTIONS, SECTION_LABELS)}
          value={values.section}
          onChange={(e) => setValue("section", e.target.value)}
        />
      </div>
      <QueryState
        query={query}
        isEmpty={(d) => d.items.length === 0}
        empty={
          <EmptyState
            title="No suggestions"
            description="Run an evaluation to get evidence-based suggestions for your headline and key skills."
          />
        }
      >
        {(data) => (
          <div className="flex flex-col gap-3">
            {data.items.map((r) => (
              <RecommendationCard key={r.id} rec={r} onOpen={setOpenId} />
            ))}
            <Pagination meta={data.meta} onPage={setPage} />
          </div>
        )}
      </QueryState>
      <RecommendationDrawer id={openId} onClose={() => setOpenId(null)} />
    </>
  );
}

export default function ProfileOptimizerPage() {
  const [tab, setTab] = useState<"suggestions" | "updates">("suggestions");
  const evaluate = useEvaluateProfile();
  const offline = useIsOffline();
  return (
    <>
      <PageHeader
        title="Naukri profile optimizer"
        description="Suggestions are drafts. Approved content is filled in by the helper; you click Save on Naukri, then it is verified."
        actions={
          <Button onClick={() => evaluate.mutate()} loading={evaluate.isPending} disabled={offline}>
            <RefreshCw className="h-4 w-4" aria-hidden />
            Evaluate profile
          </Button>
        }
      />
      {evaluate.data && evaluate.data.missing_profile_fields.length > 0 && (
        <p role="status" className="mb-4 rounded-md bg-info-muted px-3 py-2 text-sm text-info">
          Fill in these profile fields for better suggestions:{" "}
          {evaluate.data.missing_profile_fields.map(humanize).join(", ")}.
        </p>
      )}
      <div className="mb-4">
        <HealthPanel />
      </div>
      <Tabs
        label="Optimizer sections"
        value={tab}
        onChange={setTab}
        tabs={[
          { value: "suggestions", label: "Suggestions and approvals" },
          { value: "updates", label: "Naukri updates" },
        ]}
      />
      {tab === "suggestions" ? <Suggestions /> : <UpdateQueue />}
    </>
  );
}
