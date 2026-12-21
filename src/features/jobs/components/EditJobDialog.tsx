import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import type { JobDetail } from "@/features/jobs/api";
import { JobFormFields } from "@/features/jobs/components/JobFormFields";
import { useUpdateJob } from "@/features/jobs/hooks";
import { JOB_FORM_FIELDS, JobFormSchema, jobPatch, jobToForm } from "@/features/jobs/job-form";
import { applyServerErrors } from "@/lib/form-errors";

/** Mount only while editing so the form always starts from the current job. */
export function EditJobDialog({ job, onClose }: { job: JobDetail; onClose: () => void }) {
  const update = useUpdateJob(job.id);
  const original = jobToForm(job);
  const form = useForm({ resolver: zodResolver(JobFormSchema), defaultValues: original });

  const onSubmit = form.handleSubmit((v) => {
    const patch = jobPatch(v, original);
    if (Object.keys(patch).length === 0) return onClose();
    update.mutate(patch, {
      onSuccess: () => {
        if (job.latest_match)
          toast.info("The existing score is kept. Re-score to match your edits.");
        onClose();
      },
      onError: (err) => applyServerErrors(err, form.setError, JOB_FORM_FIELDS),
    });
  });

  return (
    <Dialog
      open
      onOpenChange={(o) => !o && onClose()}
      title="Edit job"
      description="Only the fields you change are saved. Existing match scores are not recalculated."
      className="max-w-2xl"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="edit-job" loading={update.isPending}>
            Save changes
          </Button>
        </>
      }
    >
      <form id="edit-job" onSubmit={onSubmit} noValidate className="grid gap-4 sm:grid-cols-2">
        <JobFormFields form={form} statusEditable={job.status !== "applied"} />
      </form>
    </Dialog>
  );
}
