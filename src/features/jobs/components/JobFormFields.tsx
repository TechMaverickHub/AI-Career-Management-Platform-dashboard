import type { UseFormReturn } from "react-hook-form";
import { Field, Input, Select, Textarea, toOptions } from "@/components/ui/form";
import { EDITABLE_JOB_STATUSES, type JobForm } from "@/features/jobs/job-form";
import { EMPLOYMENT_TYPES } from "@/lib/constants";
import { humanize } from "@/lib/formatters";

interface Props {
  form: UseFormReturn<JobForm>;
  /** Import only: the company's website and industry are not editable on a job. */
  companyExtras?: boolean;
  /** Edit only: `false` for an applied job, whose status follows its application. */
  statusEditable?: boolean;
}

export function JobFormFields({ form, companyExtras, statusEditable }: Props) {
  const e = form.formState.errors;
  const r = form.register;
  return (
    <>
      <Field label="Job title" error={e.title?.message}>
        {(p) => <Input {...p} {...r("title")} />}
      </Field>
      <Field label="Company" error={e.company_name?.message}>
        {(p) => <Input {...p} {...r("company_name")} />}
      </Field>
      <Field label="Description" error={e.description?.message} className="sm:col-span-2">
        {(p) => <Textarea {...p} rows={8} {...r("description")} />}
      </Field>
      <Field label="Location" error={e.location?.message}>
        {(p) => <Input {...p} {...r("location")} />}
      </Field>
      <Field label="Listing URL" error={e.job_url?.message}>
        {(p) => <Input {...p} type="url" {...r("job_url")} />}
      </Field>
      <Field label="Experience min (yrs)" error={e.experience_min?.message}>
        {(p) => <Input {...p} inputMode="decimal" {...r("experience_min")} />}
      </Field>
      <Field label="Experience max (yrs)" error={e.experience_max?.message}>
        {(p) => <Input {...p} inputMode="decimal" {...r("experience_max")} />}
      </Field>
      <Field label="Salary min (₹)" error={e.salary_min?.message}>
        {(p) => <Input {...p} inputMode="numeric" {...r("salary_min")} />}
      </Field>
      <Field label="Salary max (₹)" error={e.salary_max?.message}>
        {(p) => <Input {...p} inputMode="numeric" {...r("salary_max")} />}
      </Field>
      <Field label="Salary period" error={e.salary_type?.message}>
        {(p) => (
          <Select
            {...p}
            placeholder="Not given"
            options={toOptions(["annual", "monthly"])}
            {...r("salary_type")}
          />
        )}
      </Field>
      <Field label="Employment type" error={e.employment_type?.message}>
        {(p) => (
          <Select
            {...p}
            placeholder="Not given"
            options={toOptions(EMPLOYMENT_TYPES)}
            {...r("employment_type")}
          />
        )}
      </Field>
      {statusEditable && (
        <Field label="Status" error={e.status?.message}>
          {(p) => (
            <Select
              {...p}
              options={EDITABLE_JOB_STATUSES.map((s) => ({ value: s, label: humanize(s) }))}
              {...r("status")}
            />
          )}
        </Field>
      )}
      {companyExtras && (
        <>
          <Field label="Company website" error={e.company_website?.message}>
            {(p) => <Input {...p} type="url" {...r("company_website")} />}
          </Field>
          <Field label="Company industry" error={e.company_industry?.message}>
            {(p) => <Input {...p} {...r("company_industry")} />}
          </Field>
        </>
      )}
    </>
  );
}
