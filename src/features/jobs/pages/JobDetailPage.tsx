import { ArrowLeft, Calculator, MessageSquareText, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { EmptyState, LoadingBlock, QueryState } from "@/components/feedback/states";
import {
  DefinitionList,
  ExternalLink,
  PageHeader,
  Panel,
  PlainText,
} from "@/components/common/layout-parts";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { useCreateApplication } from "@/features/applications/hooks";
import type { JobDetail } from "@/features/jobs/api";
import { EditJobDialog } from "@/features/jobs/components/EditJobDialog";
import { ScoreBreakdown } from "@/features/jobs/components/ScoreBreakdown";
import { useDeleteJob, useEvaluateJob, useExplainJob, useJob } from "@/features/jobs/hooks";
import {
  formatDate,
  formatDateTime,
  formatExperienceRange,
  formatSalaryRange,
  humanize,
} from "@/lib/formatters";
import { useIsOffline } from "@/store/network-store";

function JobActions({ job }: { job: JobDetail }) {
  const evaluate = useEvaluateJob(job.id);
  const explain = useExplainJob(job.id);
  const createApp = useCreateApplication();
  const navigate = useNavigate();
  const remove = useDeleteJob();
  const offline = useIsOffline();
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  return (
    <>
      {job.job_url && (
        <span className="inline-flex h-9 items-center px-2 text-sm">
          <ExternalLink href={job.job_url}>View listing</ExternalLink>
        </span>
      )}
      <Button
        variant="secondary"
        loading={evaluate.isPending}
        disabled={offline}
        onClick={() => evaluate.mutate()}
      >
        <Calculator className="h-4 w-4" aria-hidden />
        {job.latest_match ? "Re-score" : "Score match"}
      </Button>
      <Button
        variant="secondary"
        loading={explain.isPending}
        disabled={offline || !job.latest_match}
        onClick={() => explain.mutate()}
        title={job.latest_match ? undefined : "Score the job first"}
      >
        <MessageSquareText className="h-4 w-4" aria-hidden />
        Explain score
      </Button>
      <Button
        loading={createApp.isPending}
        disabled={offline || job.status === "applied"}
        onClick={() =>
          createApp.mutate(
            { job_id: job.id },
            { onSuccess: (a) => void navigate(`/applications/${a.id}`) },
          )
        }
      >
        <Plus className="h-4 w-4" aria-hidden />
        Add to applications
      </Button>
      <Button variant="secondary" disabled={offline} onClick={() => setEditing(true)}>
        <Pencil className="h-4 w-4" aria-hidden />
        Edit
      </Button>
      <Button variant="ghost" disabled={offline} onClick={() => setDeleting(true)}>
        <Trash2 className="h-4 w-4" aria-hidden />
        Delete
      </Button>
      {editing && <EditJobDialog job={job} onClose={() => setEditing(false)} />}
      <ConfirmDialog
        open={deleting}
        onOpenChange={setDeleting}
        title="Delete this job?"
        description="The job, its sources and its match scores are deleted permanently. A job with an application cannot be deleted: delete the application first."
        confirmLabel="Delete job"
        tone="danger"
        onConfirm={async () => {
          await remove.mutateAsync(job.id);
          void navigate("/jobs", { replace: true });
        }}
      />
    </>
  );
}

export default function JobDetailPage() {
  const { id = "" } = useParams();
  const query = useJob(id);
  return (
    <>
      <Link
        to="/jobs"
        className="mb-3 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        Jobs
      </Link>
      <QueryState query={query} loading={<LoadingBlock rows={10} />}>
        {(job) => (
          <>
            <PageHeader
              title={job.title}
              description={[job.company.name, job.location].filter(Boolean).join(" · ")}
              actions={<JobActions job={job} />}
            />
            <div className="grid gap-4 lg:grid-cols-3">
              <div className="flex flex-col gap-4 lg:col-span-2">
                <Panel title="Match">
                  {job.latest_match ? (
                    <ScoreBreakdown score={job.latest_match} />
                  ) : (
                    <EmptyState
                      title="Not scored yet"
                      description="Score this job against your profile and skills."
                    />
                  )}
                </Panel>
                <Panel title="Description">
                  <PlainText text={job.description} className="text-sm leading-relaxed" />
                </Panel>
              </div>
              <div className="flex flex-col gap-4">
                <Panel title="Details">
                  <DefinitionList
                    items={[
                      ["Status", <StatusBadge key="s" domain="job" value={job.status} />],
                      ["Experience", formatExperienceRange(job.experience_min, job.experience_max)],
                      [
                        "Salary",
                        formatSalaryRange(job.salary_min, job.salary_max, job.salary_type),
                      ],
                      ["Employment", humanize(job.employment_type)],
                      ["Published", formatDate(job.published_at)],
                      ["Expires", formatDate(job.expires_at)],
                    ]}
                  />
                </Panel>
                <Panel title="Company">
                  <DefinitionList
                    items={[
                      ["Name", job.company.name],
                      ["Industry", job.company.industry ?? "—"],
                      [
                        "Website",
                        job.company.website ? (
                          <ExternalLink href={job.company.website}>
                            {job.company.website}
                          </ExternalLink>
                        ) : (
                          "—"
                        ),
                      ],
                    ]}
                  />
                </Panel>
                <Panel title="Sources">
                  <ul className="flex flex-col gap-2 text-sm">
                    {job.sources.map((s) => (
                      <li key={s.source_name + (s.source_url ?? "")}>
                        {s.source_url ? (
                          <ExternalLink href={s.source_url}>{s.source_name}</ExternalLink>
                        ) : (
                          s.source_name
                        )}
                        <span className="block text-xs text-muted-foreground">
                          First seen {formatDateTime(s.first_seen_at)} · last{" "}
                          {formatDateTime(s.last_seen_at)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </Panel>
              </div>
            </div>
          </>
        )}
      </QueryState>
    </>
  );
}
