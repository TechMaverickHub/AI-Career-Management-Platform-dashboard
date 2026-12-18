import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { statusLabel } from "@/components/common/StatusBadge";
import { useCreateApplication } from "@/features/applications/hooks";
import { APPLICATION_STATUSES, type ApplicationStatus } from "@/lib/constants";
import { emptyToNull } from "@/lib/form-errors";

const today = () => new Date().toISOString().slice(0, 10);

const Schema = z.object({
  company_name: z.string().trim().min(1, "Required").max(200),
  role: z.string().trim().min(1, "Required").max(200),
  status: z.enum(APPLICATION_STATUSES),
  application_date: z.string().refine((v) => v === "" || v <= today(), "Cannot be in the future"),
  next_follow_up: z.string(),
  resume_version: z.string().max(100),
  notes: z.string().max(5000),
});
type Form = z.infer<typeof Schema>;

const EMPTY: Form = {
  company_name: "",
  role: "",
  status: "planned",
  application_date: "",
  next_follow_up: "",
  resume_version: "",
  notes: "",
};

/** Manual application for a job that is not in the jobs list (jobs use "Add to applications"). */
export function CreateApplicationDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const create = useCreateApplication();
  const navigate = useNavigate();
  const form = useForm<Form>({ resolver: zodResolver(Schema), defaultValues: EMPTY });
  const e = form.formState.errors;
  const onSubmit = form.handleSubmit((v) =>
    create.mutate(
      {
        company_name: v.company_name.trim(),
        role: v.role.trim(),
        status: v.status as ApplicationStatus,
        application_date: emptyToNull(v.application_date),
        next_follow_up: emptyToNull(v.next_follow_up),
        resume_version: emptyToNull(v.resume_version),
        notes: emptyToNull(v.notes),
      },
      {
        onSuccess: (a) => {
          form.reset(EMPTY);
          onOpenChange(false);
          void navigate(`/applications/${a.id}`);
        },
      },
    ),
  );
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Add application"
      description="Records an application. Nothing is submitted anywhere."
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" form="create-app" loading={create.isPending}>
            Add
          </Button>
        </>
      }
    >
      <form id="create-app" onSubmit={onSubmit} noValidate className="grid gap-4 sm:grid-cols-2">
        <Field label="Company" error={e.company_name?.message}>
          {(p) => <Input {...p} {...form.register("company_name")} />}
        </Field>
        <Field label="Role" error={e.role?.message}>
          {(p) => <Input {...p} {...form.register("role")} />}
        </Field>
        <Field label="Status" error={e.status?.message}>
          {(p) => (
            <Select
              {...p}
              options={APPLICATION_STATUSES.map((s) => ({
                value: s,
                label: statusLabel("application", s),
              }))}
              {...form.register("status")}
            />
          )}
        </Field>
        <Field
          label="Application date"
          error={e.application_date?.message}
          hint="Defaults to today for sent statuses"
        >
          {(p) => <Input {...p} type="date" max={today()} {...form.register("application_date")} />}
        </Field>
        <Field label="Next follow-up" error={e.next_follow_up?.message}>
          {(p) => <Input {...p} type="date" {...form.register("next_follow_up")} />}
        </Field>
        <Field label="Resume version" error={e.resume_version?.message}>
          {(p) => <Input {...p} {...form.register("resume_version")} />}
        </Field>
        <Field label="Notes" error={e.notes?.message} className="sm:col-span-2">
          {(p) => <Textarea {...p} {...form.register("notes")} />}
        </Field>
      </form>
    </Dialog>
  );
}
