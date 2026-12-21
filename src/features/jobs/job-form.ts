/** One form for importing and editing a job; the backend stays authoritative on the rules. */
import { z } from "zod";
import type { JobDetail, JobPatch } from "@/features/jobs/api";
import { EMPLOYMENT_TYPES, type EmploymentType, type JobStatus } from "@/lib/constants";
import { emptyToNull, numberOrNull } from "@/lib/form-errors";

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

export const JobFormSchema = z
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
    /** Edit only; the import ignores it. */
    status: z.string(),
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
export type JobForm = z.infer<typeof JobFormSchema>;

export const EMPTY_JOB_FORM: JobForm = {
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
  status: "",
};

export const JOB_FORM_FIELDS = Object.keys(EMPTY_JOB_FORM);

/** The job fields the import and the update both accept, as API values. */
export function toJobFields(v: JobForm) {
  return {
    title: v.title.trim(),
    company_name: v.company_name.trim(),
    description: v.description.trim(),
    location: emptyToNull(v.location),
    job_url: emptyToNull(v.job_url),
    employment_type: emptyToNull(v.employment_type) as EmploymentType | null,
    experience_min: numberOrNull(v.experience_min),
    experience_max: numberOrNull(v.experience_max),
    salary_min: numberOrNull(v.salary_min),
    salary_max: numberOrNull(v.salary_max),
    salary_type: emptyToNull(v.salary_type) as "annual" | "monthly" | null,
  };
}

export function toImportBody(v: JobForm) {
  return {
    ...toJobFields(v),
    company_website: emptyToNull(v.company_website),
    company_industry: emptyToNull(v.company_industry),
  };
}

const text = (v: string | number | null | undefined) =>
  v === null || v === undefined ? "" : String(v);

export function jobToForm(job: JobDetail): JobForm {
  return {
    title: job.title,
    company_name: job.company.name,
    description: job.description,
    location: text(job.location),
    job_url: text(job.job_url),
    company_website: "",
    company_industry: "",
    employment_type: (job.employment_type ?? "") as JobForm["employment_type"],
    experience_min: text(job.experience_min),
    experience_max: text(job.experience_max),
    salary_min: text(job.salary_min),
    salary_max: text(job.salary_max),
    salary_type: text(job.salary_type),
    status: job.status,
  };
}

/** Only what changed, compared as API values, so an untouched field is never sent. */
export function jobPatch(edited: JobForm, original: JobForm): JobPatch {
  const next: Record<string, unknown> = { ...toJobFields(edited), status: edited.status };
  const before: Record<string, unknown> = { ...toJobFields(original), status: original.status };
  return Object.fromEntries(Object.entries(next).filter(([k, v]) => v !== before[k]));
}

/** `applied` follows the application, so it is never offered (backend: 409). */
export const EDITABLE_JOB_STATUSES = [
  "new",
  "active",
  "archived",
  "expired",
  "manual_review",
] satisfies JobStatus[];
