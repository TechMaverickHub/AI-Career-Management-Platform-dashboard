import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate, useParams } from "react-router";
import { z } from "zod";
import { EmptyState, LoadingBlock, QueryState } from "@/components/feedback/states";
import {
  DefinitionList,
  PageHeader,
  Panel,
  ScoreIndicator,
} from "@/components/common/layout-parts";
import { StatusBadge, statusLabel } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog, Dialog } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import type { Application } from "@/features/applications/api";
import {
  useApplication,
  useDeleteApplication,
  useUpdateApplication,
} from "@/features/applications/hooks";
import { InterviewForm } from "@/features/interviews/components/InterviewForm";
import { InterviewList } from "@/features/interviews/components/InterviewList";
import { useCreateInterview, useInterviews } from "@/features/interviews/hooks";
import { useJob } from "@/features/jobs/hooks";
import type { ApplicationStatus } from "@/lib/constants";
import { applyServerErrors, emptyToNull } from "@/lib/form-errors";
import { formatDateTime } from "@/lib/formatters";
import { useIsOffline } from "@/store/network-store";

const Schema = z.object({
  role: z.string().trim().min(1, "Required").max(200),
  status: z.string(),
  application_date: z.string(),
  next_follow_up: z.string(),
  resume_version: z.string().max(100),
  notes: z.string().max(5000),
});
type Form = z.infer<typeof Schema>;

const toForm = (a: Application): Form => ({
  role: a.role,
  status: a.status,
  application_date: a.application_date ?? "",
  next_follow_up: a.next_follow_up ?? "",
  resume_version: a.resume_version ?? "",
  notes: a.notes ?? "",
});

function EditForm({ app }: { app: Application }) {
  const update = useUpdateApplication();
  const offline = useIsOffline();
  const form = useForm<Form>({ resolver: zodResolver(Schema), defaultValues: toForm(app) });
  const e = form.formState.errors;
  const statuses: ApplicationStatus[] = [app.status, ...(app.allowed_statuses ?? [])];
  const onSubmit = form.handleSubmit((v) => {
    // Only changed fields are sent (PATCH semantics); null clears an optional field.
    const dirty = form.formState.dirtyFields;
    const body = {
      ...(dirty.role ? { role: v.role.trim() } : {}),
      ...(dirty.status ? { status: v.status as ApplicationStatus } : {}),
      ...(dirty.application_date ? { application_date: emptyToNull(v.application_date) } : {}),
      ...(dirty.next_follow_up ? { next_follow_up: emptyToNull(v.next_follow_up) } : {}),
      ...(dirty.resume_version ? { resume_version: emptyToNull(v.resume_version) } : {}),
      ...(dirty.notes ? { notes: emptyToNull(v.notes) } : {}),
    };
    update.mutate(
      { id: app.id, body },
      {
        onSuccess: (a) => form.reset(toForm(a)),
        onError: (err) => applyServerErrors(err, form.setError, Object.keys(Schema.shape)),
      },
    );
  });
  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-4 sm:grid-cols-2">
      <Field label="Role" error={e.role?.message}>
        {(p) => <Input {...p} {...form.register("role")} />}
      </Field>
      <Field
        label="Status"
        error={e.status?.message}
        hint="Only moves the backend allows from the current stage"
      >
        {(p) => (
          <Select
            {...p}
            options={statuses.map((s) => ({ value: s, label: statusLabel("application", s) }))}
            {...form.register("status")}
          />
        )}
      </Field>
      <Field label="Application date" error={e.application_date?.message}>
        {(p) => <Input {...p} type="date" {...form.register("application_date")} />}
      </Field>
      <Field label="Next follow-up" error={e.next_follow_up?.message}>
        {(p) => <Input {...p} type="date" {...form.register("next_follow_up")} />}
      </Field>
      <Field label="Resume version" error={e.resume_version?.message}>
        {(p) => <Input {...p} {...form.register("resume_version")} />}
      </Field>
      <Field label="Notes" error={e.notes?.message} className="sm:col-span-2">
        {(p) => <Textarea {...p} rows={5} {...form.register("notes")} />}
      </Field>
      <div className="flex justify-end sm:col-span-2">
        <Button
          type="submit"
          loading={update.isPending}
          disabled={!form.formState.isDirty || offline}
        >
          Save changes
        </Button>
      </div>
    </form>
  );
}

function LinkedJob({ jobId }: { jobId: string }) {
  const job = useJob(jobId);
  if (!job.data) return null;
  return (
    <Panel title="Job">
      <DefinitionList
        items={[
          [
            "Job",
            <Link key="j" to={`/jobs/${jobId}`} className="text-accent hover:underline">
              {job.data.title}
            </Link>,
          ],
          [
            "Match",
            <ScoreIndicator
              key="m"
              score={job.data.latest_match?.overall_score ?? job.data.match_score}
              band={job.data.latest_match?.band}
              stretch={job.data.latest_match?.is_stretch}
            />,
          ],
        ]}
      />
    </Panel>
  );
}

function Interviews({ applicationId }: { applicationId: string }) {
  const query = useInterviews({
    page: 1,
    page_size: 50,
    application_id: applicationId,
    sort: "round",
  });
  const create = useCreateInterview();
  const [adding, setAdding] = useState(false);
  const offline = useIsOffline();
  return (
    <Panel
      title="Interview history"
      actions={
        <Button size="sm" variant="secondary" disabled={offline} onClick={() => setAdding(true)}>
          <Plus className="h-4 w-4" aria-hidden />
          Add round
        </Button>
      }
    >
      <QueryState
        query={query}
        isEmpty={(d) => d.items.length === 0}
        empty={<EmptyState title="No interviews yet" />}
      >
        {(d) => <InterviewList interviews={d.items} showApplication={false} />}
      </QueryState>
      <Dialog
        open={adding}
        onOpenChange={setAdding}
        title="Add interview round"
        className="max-w-2xl"
      >
        <InterviewForm
          submitLabel="Add interview"
          pending={create.isPending}
          onCancel={() => setAdding(false)}
          onSubmit={(body, onError) =>
            create.mutate(
              { ...body, application_id: applicationId },
              { onSuccess: () => setAdding(false), onError },
            )
          }
        />
      </Dialog>
    </Panel>
  );
}

export default function ApplicationDetailPage() {
  const { id = "" } = useParams();
  const query = useApplication(id);
  const remove = useDeleteApplication();
  const navigate = useNavigate();
  const [deleting, setDeleting] = useState(false);
  const offline = useIsOffline();
  return (
    <>
      <Link
        to="/applications"
        className="mb-3 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        Applications
      </Link>
      <QueryState query={query} loading={<LoadingBlock rows={8} />}>
        {(app) => (
          <>
            <PageHeader
              title={app.role}
              description={app.company.name}
              actions={
                <>
                  <StatusBadge domain="application" value={app.status} />
                  <Button variant="ghost" disabled={offline} onClick={() => setDeleting(true)}>
                    <Trash2 className="h-4 w-4" aria-hidden />
                    Delete
                  </Button>
                </>
              }
            />
            <div className="grid gap-4 lg:grid-cols-3">
              <div className="flex flex-col gap-4 lg:col-span-2">
                <Panel title="Details">
                  <EditForm key={app.updated_at} app={app} />
                </Panel>
                <Interviews applicationId={app.id} />
              </div>
              <div className="flex flex-col gap-4">
                {app.job_id && <LinkedJob jobId={app.job_id} />}
                <Panel title="Record">
                  <DefinitionList
                    items={[
                      ["Created", formatDateTime(app.created_at)],
                      ["Updated", formatDateTime(app.updated_at)],
                    ]}
                  />
                </Panel>
              </div>
            </div>
            <ConfirmDialog
              open={deleting}
              onOpenChange={setDeleting}
              title="Delete this application?"
              description="The application and all its interviews are deleted permanently. A linked job returns to active."
              confirmLabel="Delete application"
              tone="danger"
              onConfirm={async () => {
                await remove.mutateAsync(app.id);
                void navigate("/applications", { replace: true });
              }}
            />
          </>
        )}
      </QueryState>
    </>
  );
}
