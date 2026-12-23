import { z } from "zod";
import type { ProjectInput, ProjectPatch } from "@/features/projects/api";
import { emptyToNull } from "@/lib/form-errors";

export const ProjectFormSchema = z.object({
  name: z.string().trim().min(1, "Required").max(200),
  role: z.string().max(200),
  period: z.string().max(100),
  tech_stack: z.array(z.string().max(100)).max(30),
  url: z
    .string()
    .trim()
    .refine((v) => v === "" || /^https?:\/\/\S+$/i.test(v), "Must start with http:// or https://"),
  description: z.string().max(5000),
});
export type ProjectForm = z.infer<typeof ProjectFormSchema>;

export const PROJECT_FIELDS = Object.keys(ProjectFormSchema.shape);

export function toProjectForm(p?: ProjectInput): ProjectForm {
  return {
    name: p?.name ?? "",
    role: p?.role ?? "",
    period: p?.period ?? "",
    tech_stack: p?.tech_stack ?? [],
    url: p?.url ?? "",
    description: p?.description ?? "",
  };
}

export function toProjectBody(v: ProjectForm): ProjectInput {
  return {
    name: v.name.trim(),
    role: emptyToNull(v.role),
    period: emptyToNull(v.period),
    tech_stack: v.tech_stack,
    url: emptyToNull(v.url),
    description: emptyToNull(v.description),
  };
}

/** Only what changed; `tech_stack` replaces the whole list. */
export function projectPatch(edited: ProjectForm, original: ProjectForm): ProjectPatch {
  const before: Record<string, unknown> = toProjectBody(original);
  return Object.fromEntries(
    Object.entries(toProjectBody(edited)).filter(
      ([k, v]) => JSON.stringify(v) !== JSON.stringify(before[k]),
    ),
  );
}
