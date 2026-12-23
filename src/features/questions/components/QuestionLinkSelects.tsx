/** Skill, interview and project pickers, used by the question form and the list filters. */
import { useInterviews } from "@/features/interviews/hooks";
import { useProjects } from "@/features/projects/hooks";
import { useSkills } from "@/features/skills/hooks";
import { Select, type Option } from "@/components/ui/form";
import { humanize } from "@/lib/formatters";
import type { SelectHTMLAttributes } from "react";

export type LinkField = "skill_id" | "interview_id" | "project_id";

// One page of 100 (the backend maximum) is far more than one person's list.
const PAGE = { page: 1, page_size: 100 };

function useLinkOptions(field: LinkField): Option[] {
  const skills = useSkills(PAGE);
  const interviews = useInterviews(PAGE);
  const projects = useProjects(PAGE);
  if (field === "skill_id") {
    return (skills.data?.items ?? []).map((s) => ({ value: s.id, label: s.name }));
  }
  if (field === "project_id") {
    return (projects.data?.items ?? []).map((p) => ({ value: p.id, label: p.name }));
  }
  return (interviews.data?.items ?? []).map((i) => ({
    value: i.id,
    label: `${i.application.company.name} · round ${i.round} · ${humanize(i.interview_type)}`,
  }));
}

type Props = Omit<SelectHTMLAttributes<HTMLSelectElement>, "value"> & {
  field: LinkField;
  value: string;
  placeholder: string;
};

export function LinkSelect({ field, value, ...props }: Props) {
  const options = useLinkOptions(field);
  // Keep the current link visible while options load (or if it is past the first page).
  const missing = value !== "" && !options.some((o) => o.value === value);
  return (
    <Select
      {...props}
      value={value}
      options={missing ? [...options, { value, label: "Current selection" }] : options}
    />
  );
}
