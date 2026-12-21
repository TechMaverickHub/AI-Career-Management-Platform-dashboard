import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { JobFormFields } from "@/features/jobs/components/JobFormFields";
import { useImportJob } from "@/features/jobs/hooks";
import {
  EMPTY_JOB_FORM,
  JOB_FORM_FIELDS,
  JobFormSchema,
  toImportBody,
  type JobForm,
} from "@/features/jobs/job-form";
import { applyServerErrors } from "@/lib/form-errors";

export function ImportJobDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const importJob = useImportJob();
  const navigate = useNavigate();
  const form = useForm<JobForm>({
    resolver: zodResolver(JobFormSchema),
    defaultValues: EMPTY_JOB_FORM,
  });

  const onSubmit = form.handleSubmit((v) => {
    const body = toImportBody(v);
    importJob.mutate(body, {
      onSuccess: (r) => {
        form.reset(EMPTY_JOB_FORM);
        onOpenChange(false);
        void navigate(`/jobs/${r.data.id}`);
      },
      onError: (err) => applyServerErrors(err, form.setError, JOB_FORM_FIELDS),
    });
  });

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Import a job description"
      description="Paste a job you found. Duplicates (same link or same text) open the existing job."
      className="max-w-2xl"
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" form="import-job" loading={importJob.isPending}>
            Import
          </Button>
        </>
      }
    >
      <form id="import-job" onSubmit={onSubmit} noValidate className="grid gap-4 sm:grid-cols-2">
        <JobFormFields form={form} companyExtras />
      </form>
    </Dialog>
  );
}
