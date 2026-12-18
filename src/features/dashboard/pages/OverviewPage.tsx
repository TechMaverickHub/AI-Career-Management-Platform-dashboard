/**
 * Overview: every number comes from a backend response. Sections load independently, so one
 * failing section does not blank the page.
 */
import { Link } from "react-router";
import { EmptyState, LoadingBlock, QueryState } from "@/components/feedback/states";
import {
  PageHeader,
  Panel,
  ProgressBar,
  ScoreIndicator,
  Stat,
} from "@/components/common/layout-parts";
import { statusLabel } from "@/components/common/StatusBadge";
import { CountBarChart } from "@/components/charts/ChartContainer";
import { Badge } from "@/components/ui/badge";
import type { Overview } from "@/features/dashboard/api";
import { useActivity, useHealth, useOverview } from "@/features/dashboard/hooks";
import { useInterviews } from "@/features/interviews/hooks";
import { useJobRecommendations } from "@/features/jobs/hooks";
import { useRecommendations } from "@/features/profile-optimizer/hooks";
import { useRecruiters } from "@/features/recruiters/hooks";
import { useSyncStatus } from "@/features/sync/hooks";
import { APPLICATION_STATUSES } from "@/lib/constants";
import { formatDateTime, formatRelative, humanize } from "@/lib/formatters";

const NOT_REPORTED = <span className="text-sm text-muted-foreground">Not reported</span>;

function CareerHealth({ data }: { data: Overview }) {
  const pending = useRecommendations({ page: 1, page_size: 1, status: "pending" });
  const { profile, skills } = data;
  const coverage =
    skills && skills.total > 0 ? Math.round((skills.verified / skills.total) * 100) : null;
  return (
    <Panel
      title="Career health"
      actions={
        <Link to="/profile-optimizer" className="text-sm text-accent hover:underline">
          Optimizer
        </Link>
      }
    >
      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-2">
          <Stat
            label="Profile completeness"
            value={profile ? `${profile.completeness_percent}%` : "—"}
          />
          {profile && (
            <ProgressBar value={profile.completeness_percent} label="Profile completeness" />
          )}
        </div>
        <div className="flex flex-col gap-2">
          <Stat
            label="Verified skills"
            value={skills ? `${skills.verified} / ${skills.total}` : "—"}
          />
          {coverage !== null && <ProgressBar value={coverage} label="Verified skill coverage" />}
        </div>
        <Stat label="Pending suggestions" value={pending.data?.meta.total ?? "—"} />
        <Stat
          label="Snapshot version"
          value={profile?.latest_snapshot_version ?? "—"}
          hint={profile?.updated_at ? `Updated ${formatRelative(profile.updated_at)}` : undefined}
        />
      </div>
      {profile && profile.missing_fields.length > 0 && (
        <p className="mt-3 text-sm">
          <span className="text-muted-foreground">Missing: </span>
          {profile.missing_fields.map(humanize).join(", ")} ·{" "}
          <Link to="/career-profile" className="text-accent hover:underline">
            complete
          </Link>
        </p>
      )}
    </Panel>
  );
}

function JobSearch({ data }: { data: Overview }) {
  const recommended = useJobRecommendations(1, 5);
  return (
    <Panel
      title="Job search"
      actions={
        <Link to="/jobs" className="text-sm text-accent hover:underline">
          All jobs
        </Link>
      }
    >
      <div className="mb-4 grid grid-cols-3 gap-4">
        <Stat label="Jobs tracked" value={data.jobs?.total ?? "—"} />
        <Stat label="New" value={data.jobs?.by_status.new ?? 0} />
        <Stat
          label="Strong & suitable"
          value={recommended.data?.meta.total ?? "—"}
          hint="score ≥ 60"
        />
      </div>
      <h3 className="mb-2 text-xs font-medium text-muted-foreground">Recommended</h3>
      <QueryState
        query={recommended}
        loading={<LoadingBlock rows={3} />}
        isEmpty={(d) => d.items.length === 0}
        empty={<p className="text-sm text-muted-foreground">No scored recommendations yet.</p>}
      >
        {(d) => (
          <ul className="flex flex-col gap-1.5 text-sm">
            {d.items.map((j) => (
              <li key={j.id} className="flex items-center justify-between gap-2">
                <Link to={`/jobs/${j.id}`} className="truncate hover:text-accent hover:underline">
                  {j.title} · <span className="text-muted-foreground">{j.company.name}</span>
                </Link>
                <ScoreIndicator score={j.match_score} />
              </li>
            ))}
          </ul>
        )}
      </QueryState>
    </Panel>
  );
}

function ApplicationActivity({ data }: { data: Overview }) {
  const apps = data.applications;
  const chart = APPLICATION_STATUSES.map((s) => ({
    name: statusLabel("application", s),
    value: apps?.by_status[s] ?? 0,
  }));
  return (
    <Panel
      title="Application pipeline"
      actions={
        <Link to="/applications" className="text-sm text-accent hover:underline">
          Pipeline
        </Link>
      }
    >
      {apps ? (
        <>
          <div className="mb-3 grid grid-cols-3 gap-4">
            <Stat label="Total" value={apps.total} />
            <Stat label="In interviews" value={apps.by_status.interview ?? 0} />
            <Stat label="Follow-ups due" value={apps.follow_ups_due} />
          </div>
          <CountBarChart title="Applications by stage" data={chart} />
        </>
      ) : (
        NOT_REPORTED
      )}
    </Panel>
  );
}

function Upcoming({ data }: { data: Overview }) {
  const interviews = useInterviews({
    page: 1,
    page_size: 3,
    upcoming: "true",
    sort: "scheduled_at",
  });
  return (
    <Panel
      title="Upcoming"
      actions={
        <Link to="/interviews" className="text-sm text-accent hover:underline">
          Interviews
        </Link>
      }
    >
      <div className="mb-3 grid grid-cols-3 gap-4">
        <Stat label="Interviews ahead" value={data.interviews?.upcoming ?? "—"} />
        <Stat label="Follow-ups due" value={data.applications?.follow_ups_due ?? "—"} />
        <Stat label="Unread alerts" value={data.notifications?.unread ?? "—"} />
      </div>
      <QueryState
        query={interviews}
        loading={<LoadingBlock rows={2} />}
        isEmpty={(d) => d.items.length === 0}
        empty={<p className="text-sm text-muted-foreground">No interviews scheduled.</p>}
      >
        {(d) => (
          <ul className="flex flex-col gap-1.5 text-sm">
            {d.items.map((i) => (
              <li key={i.id} className="flex justify-between gap-2">
                <Link
                  to={`/interviews/${i.id}`}
                  className="truncate hover:text-accent hover:underline"
                >
                  {i.application.role} · round {i.round}
                </Link>
                <span className="shrink-0 text-muted-foreground">
                  {formatDateTime(i.scheduled_at)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </QueryState>
    </Panel>
  );
}

function Growth({ data }: { data: Overview }) {
  const l = data.learning;
  return (
    <Panel
      title="Career growth"
      actions={
        <Link to="/learning" className="text-sm text-accent hover:underline">
          Learning
        </Link>
      }
    >
      {l ? (
        <div className="grid grid-cols-3 gap-4">
          <Stat label="Hours spent" value={l.hours_total} />
          <Stat label="In progress" value={l.by_status.in_progress ?? 0} />
          <Stat label="Completed" value={l.by_status.completed ?? 0} />
        </div>
      ) : (
        NOT_REPORTED
      )}
    </Panel>
  );
}

function RecruiterActivity() {
  const recruiters = useRecruiters({ page: 1, page_size: 5, sort: "-last_contacted_at" });
  return (
    <Panel
      title="Recruiter activity"
      actions={
        <Link to="/recruiters" className="text-sm text-accent hover:underline">
          CRM
        </Link>
      }
    >
      <QueryState
        query={recruiters}
        loading={<LoadingBlock rows={3} />}
        isEmpty={(d) => d.items.length === 0}
        empty={<p className="text-sm text-muted-foreground">No recruiters yet.</p>}
      >
        {(d) => (
          <ul className="flex flex-col gap-1.5 text-sm">
            {d.items.map((r) => (
              <li key={r.id} className="flex justify-between gap-2">
                <span className="truncate">
                  {r.name}
                  {r.company && <span className="text-muted-foreground"> · {r.company.name}</span>}
                </span>
                <span className="shrink-0 text-muted-foreground">
                  {r.last_contacted_at ? formatRelative(r.last_contacted_at) : "Never"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </QueryState>
    </Panel>
  );
}

function RecentActivity() {
  const activity = useActivity(1, 8);
  return (
    <Panel title="Recent activity">
      <QueryState
        query={activity}
        loading={<LoadingBlock rows={4} />}
        isEmpty={(d) => d.items.length === 0}
        empty={<EmptyState title="No activity yet" />}
      >
        {(d) => (
          <ul className="flex flex-col gap-1.5 text-sm">
            {d.items.map((e) => (
              <li key={e.id} className="flex justify-between gap-2">
                <span className="truncate">{e.summary}</span>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {formatRelative(e.created_at)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </QueryState>
    </Panel>
  );
}

function SystemHealth() {
  const health = useHealth();
  const sync = useSyncStatus();
  const h = health.data;
  return (
    <Panel
      title="System health"
      actions={
        <Link to="/settings" className="text-sm text-accent hover:underline">
          Settings
        </Link>
      }
    >
      <ul className="flex flex-col gap-2 text-sm">
        <li className="flex justify-between">
          <span>API</span>
          {health.isError ? (
            <Badge tone="danger">Unreachable</Badge>
          ) : h ? (
            <Badge tone={h.status === "ok" ? "success" : "warning"}>
              {h.status === "ok" ? "OK" : "Degraded"}
            </Badge>
          ) : (
            "…"
          )}
        </li>
        <li className="flex justify-between">
          <span>Database migrations</span>
          {h ? (
            <Badge tone={h.migrations.up_to_date ? "success" : "warning"}>
              {h.migrations.up_to_date ? "Up to date" : "Behind"}
            </Badge>
          ) : (
            "…"
          )}
        </li>
        {h?.providers &&
          Object.entries(h.providers).map(([name, state]) => (
            <li key={name} className="flex justify-between">
              <span>AI provider: {humanize(name)}</span>
              <Badge tone={state === "configured" ? "success" : "neutral"}>{humanize(state)}</Badge>
            </li>
          ))}
        <li className="flex justify-between">
          <span>GitHub sync</span>
          {sync.data ? (
            sync.data.configured ? (
              <span className="text-muted-foreground">
                Last push {formatRelative(sync.data.last_push_at)}
              </span>
            ) : (
              <Badge>Not configured</Badge>
            )
          ) : (
            "…"
          )}
        </li>
        <li className="flex justify-between">
          <span>Windows helper, backups</span>
          <span className="text-muted-foreground">Not reported by the API</span>
        </li>
      </ul>
    </Panel>
  );
}

export default function OverviewPage() {
  const overview = useOverview();
  return (
    <>
      <PageHeader
        title="Overview"
        description={
          overview.data?.activity?.last_login_at
            ? `Last sign-in ${formatRelative(overview.data.activity.last_login_at)}`
            : undefined
        }
      />
      <QueryState query={overview} loading={<LoadingBlock rows={10} />}>
        {(data) => (
          <div className="grid gap-4 lg:grid-cols-2">
            <CareerHealth data={data} />
            <JobSearch data={data} />
            <ApplicationActivity data={data} />
            <Upcoming data={data} />
            <Growth data={data} />
            <RecruiterActivity />
            <RecentActivity />
            <SystemHealth />
          </div>
        )}
      </QueryState>
    </>
  );
}
