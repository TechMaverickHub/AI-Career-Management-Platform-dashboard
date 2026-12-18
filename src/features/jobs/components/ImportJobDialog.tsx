import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea, toOptions } from "@/components/ui/form";
import { useImportJob } from "@/features/jobs/hooks";
import { EMPLOYMENT_TYPES, type EmploymentType } from "@/lib/constants";
import { applyServerErrors, emptyToNull, numberOrNull } from "@/lib/form-errors";

const optionalNumber = (max: number) =>
  z
    .string()
    .trim()
    .refine(
      (v) => v === "" || (Number.isFinite(Number(v)) && Number(v) >= 0 && Number(v) <= max),
      `0–${max}`,
    );
const httpUrl = z
  .string()
  .trim()
  .refine((v) => v === "" || /^https?:\/\/\S+$/i.test(v), "Must start with http:// or https://");

const ImportSchema = z
  .object({
    title: z.string().trim().min(1, "Required").max(200),
    company_name: z.string().trim().min(1, "Required").max(200),
    description: z.string().trim().min(1, "Paste the job description").max(50_000),
    location: z.string().max(200),
    job_url: httpUrl,
    company_website: httpUrl,
    company_industry: z.string().max(100),
    employment_type: z.union([z.enum(EMPLOYMENT_TYPES), z.literal("")]),
    experience_min: optionalNumber(60),
    experience_max: optionalNumber(60),
    salary_min: optionalNumber(1_000_000_000),
    salary_max: optionalNumber(1_000_000_000),
    salary_type: z.string(),
  })
  .refine((v) => !(v.salary_min || v.salary_max) || v.salary_type, {
    path: ["salary_type"],
    message: "Choose annual or monthly",
  })
  .refine(
    (v) =>
      !v.experience_min ||
      !v.experience_max ||
      Number(v.experience_min) <= Number(v.experience_max),
    { path: ["experience_max"], message: "Must be ≥ minimum" },
  )
  .refine((v) => !v.salary_min || !v.salary_max || Number(v.salary_min) <= Number(v.salary_max), {
    path: ["salary_max"],
    message: "Must be ≥ minimum",
  });
type ImportForm = z.infer<typeof ImportSchema>;

const EMPTY: ImportForm = {
  title: "",
  company_name: "",
  description: "",
  location: "",
  job_url: "",
  company_website: "",
  company_industry: "",
  employment_type: "",
  experience_min: "",
  experience_max: "",
  salary_min: "",
  salary_max: "",
  salary_type: "",
};

export function ImportJobDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const importJob = useImportJob();
  const navigate = useNavigate();
  const form = useForm<ImportForm>({ resolver: zodResolver(ImportSchema), defaultValues: EMPTY });
  const e = form.formState.errors;

  const onSubmit = form.handleSubmit((v) => {
    const body = {
      title: v.title.trim(),
      company_name: v.company_name.trim(),
      description: v.description,
      location: emptyToNull(v.location),
      job_url: emptyToNull(v.job_url),
      company_website: emptyToNull(v.company_website),
      company_industry: emptyToNull(v.company_industry),
      employment_type: emptyToNull(v.employment_type) as EmploymentType | null,
      experience_min: numberOrNull(v.experience_min),
      experience_max: numberOrNull(v.experience_max),
      salary_min: numberOrNull(v.salary_min),
      salary_max: numberOrNull(v.salary_max),
      salary_type: emptyToNull(v.salary_type) as "annual" | "monthly" | null,
    };
    importJob.mutate(body, {
      onSuccess: (r) => {
        form.reset(EMPTY);
        onOpenChange(false);
        void navigate(`/jobs/${r.data.id}`);
      },
      onError: (err) => applyServerErrors(err, form.setError, Object.keys(EMPTY)),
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
        <Field label="Job title" error={e.title?.message}>
          {(p) => <Input {...p} {...form.register("title")} />}
        </Field>
        <Field label="Company" error={e.company_name?.message}>
          {(p) => <Input {...p} {...form.register("company_name")} />}
        </Field>
        <Field label="Description" error={e.description?.message} className="sm:col-span-2">
          {(p) => <Textarea {...p} rows={8} {...form.register("description")} />}
        </Field>
        <Field label="Location" error={e.location?.message}>
          {(p) => <Input {...p} {...form.register("location")} />}
        </Field>
        <Field label="Listing URL" error={e.job_url?.message}>
          {(p) => <Input {...p} type="url" {...form.register("job_url")} />}
        </Field>
        <Field label="Experience min (yrs)" error={e.experience_min?.message}>
          {(p) => <Input {...p} inputMode="decimal" {...form.register("experience_min")} />}
        </Field>
        <Field label="Experience max (yrs)" error={e.experience_max?.message}>
          {(p) => <Input {...p} inputMode="decimal" {...form.register("experience_max")} />}
        </Field>
        <Field label="Salary min (₹)" error={e.salary_min?.message}>
          {(p) => <Input {...p} inputMode="numeric" {...form.register("salary_min")} />}
        </Field>
        <Field label="Salary max (₹)" error={e.salary_max?.message}>
          {(p) => <Input {...p} inputMode="numeric" {...form.register("salary_max")} />}
        </Field>
        <Field label="Salary period" error={e.salary_type?.message}>
          {(p) => (
            <Select
              {...p}
              placeholder="Not given"
              options={toOptions(["annual", "monthly"])}
              {...form.register("salary_type")}
            />
          )}
        </Field>
        <Field label="Employment type" error={e.employment_type?.message}>
          {(p) => (
            <Select
              {...p}
              placeholder="Not given"
              options={toOptions(EMPLOYMENT_TYPES)}
              {...form.register("employment_type")}
            />
          )}
        </Field>
        <Field label="Company website" error={e.company_website?.message}>
          {(p) => <Input {...p} type="url" {...form.register("company_website")} />}
        </Field>
        <Field label="Company industry" error={e.company_industry?.message}>
          {(p) => <Input {...p} {...form.register("company_industry")} />}
        </Field>
      </form>
    </Dialog>
  );
}
