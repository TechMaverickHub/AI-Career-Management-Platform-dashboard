import { ArrowLeft, Plus, Sparkles } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router";
import { EmptyState, LoadingBlock, QueryState } from "@/components/feedback/states";
import { DefinitionList, PageHeader, Panel } from "@/components/common/layout-parts";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Preparation } from "@/features/interviews/api";
import { InterviewForm } from "@/features/interviews/components/InterviewForm";
import {
  useInterview,
  usePreparation,
  usePrepareInterview,
  useUpdateInterview,
} from "@/features/interviews/hooks";
import { QuestionFormDialog } from "@/features/questions/components/QuestionFormDialog";
import { errorDetail } from "@/lib/errors";
import { formatDateTime, humanize } from "@/lib/formatters";
import { useIsOffline } from "@/store/network-store";

function PreparationView({ prep }: { prep: Preparation }) {
  return (
    <div className="flex flex-col gap-5 text-sm">
      <p className="text-xs text-muted-foreground">
        AI-generated {formatDateTime(prep.created_at)}. Review it critically; regenerate for a new
        version.
      </p>
      <section>
        <h3 className="mb-2 font-semibold">Focus areas</h3>
        <ul className="flex flex-col gap-2">
          {prep.focus_areas.map((f) => (
            <li key={f.topic} className="rounded-md border border-border p-2">
              <span className="font-medium">{f.topic}</span>{" "}
              {f.skill && <Badge tone="accent">{f.skill}</Badge>}
              <p className="text-muted-foreground">{f.reason}</p>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h3 className="mb-2 font-semibold">Practice questions</h3>
        <ol className="flex list-decimal flex-col gap-2 pl-5">
          {prep.questions.map((q) => (
            <li key={q.question}>
              <span>{q.question}</span> <Badge>{humanize(q.kind)}</Badge>
              {q.tips && <p className="text-muted-foreground">Tip: {q.tips}</p>}
            </li>
          ))}
        </ol>
      </section>
      <section>
        <h3 className="mb-2 font-semibold">Questions to ask them</h3>
        <ul className="flex list-disc flex-col gap-1 pl-5">
          {prep.questions_to_ask.map((q) => (
            <li key={q}>{q}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function PreparationPanel({ interviewId }: { interviewId: string }) {
  const query = usePreparation(interviewId);
  const prepare = usePrepareInterview(interviewId);
  const offline = useIsOffline();
  const runId = errorDetail(prepare.error, "run_id");
  return (
    <Panel
      title="Preparation"
      actions={
        <Button
          size="sm"
          variant="secondary"
          loading={prepare.isPending}
          disabled={offline}
          onClick={() => prepare.mutate()}
        >
          <Sparkles className="h-4 w-4" aria-hidden />
          {query.data ? "Regenerate" : "Generate"}
        </Button>
      }
    >
      {runId && (
        <p role="alert" className="mb-3 text-xs text-danger">
          AI run {runId} failed; the previous preparation is kept.
        </p>
      )}
      <QueryState
        query={query}
        isEmpty={(d) => d === null}
        empty={
          <EmptyState
            title="No preparation yet"
            description="Uses the role, company, your skills and the job description. Your notes and feedback are never sent."
          />
        }
      >
        {(prep) => (prep ? <PreparationView prep={prep} /> : null)}
      </QueryState>
    </Panel>
  );
}

function NoteQuestion({ interviewId }: { interviewId: string }) {
  const offline = useIsOffline();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="secondary" disabled={offline} onClick={() => setOpen(true)}>
        <Plus className="h-4 w-4" aria-hidden />
        Note a question I was asked
      </Button>
      {open && (
        <QuestionFormDialog
          question={null}
          defaults={{ interview_id: interviewId }}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}

export default function InterviewDetailPage() {
  const { id = "" } = useParams();
  const query = useInterview(id);
  const update = useUpdateInterview();
  return (
    <>
      <Link
        to="/interviews"
        className="mb-3 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        Interviews
      </Link>
      <QueryState query={query} loading={<LoadingBlock rows={8} />}>
        {(iv) => (
          <>
            <PageHeader
              title={`Round ${iv.round} · ${humanize(iv.interview_type)}`}
              description={`${iv.application.role} at ${iv.application.company.name}`}
              actions={<NoteQuestion interviewId={iv.id} />}
            />
            <div className="grid gap-4 lg:grid-cols-5">
              <div className="flex flex-col gap-4 lg:col-span-3">
                <PreparationPanel interviewId={iv.id} />
              </div>
              <div className="flex flex-col gap-4 lg:col-span-2">
                <Panel title="Application">
                  <DefinitionList
                    items={[
                      [
                        "Role",
                        <Link
                          key="a"
                          to={`/applications/${iv.application.id}`}
                          className="text-accent hover:underline"
                        >
                          {iv.application.role}
                        </Link>,
                      ],
                      [
                        "Stage",
                        <StatusBadge key="s" domain="application" value={iv.application.status} />,
                      ],
                      ["Scheduled", formatDateTime(iv.scheduled_at)],
                    ]}
                  />
                </Panel>
                <Panel title="Notes, feedback and next actions">
                  <InterviewForm
                    key={iv.updated_at}
                    interview={iv}
                    submitLabel="Save"
                    pending={update.isPending}
                    onSubmit={(body, onError) => update.mutate({ id: iv.id, body }, { onError })}
                  />
                </Panel>
              </div>
            </div>
          </>
        )}
      </QueryState>
    </>
  );
}
