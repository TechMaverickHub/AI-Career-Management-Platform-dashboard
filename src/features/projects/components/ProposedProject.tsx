/** One resume proposal: selectable, and editable before it is saved. */
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/form";
import type { ProjectInput } from "@/features/projects/api";
import { ProjectFields } from "@/features/projects/components/ProjectFields";
import { ProjectFormSchema, toProjectBody, toProjectForm } from "@/features/projects/project-form";

interface Props {
  project: ProjectInput;
  selected: boolean;
  onSelect: (on: boolean) => void;
  onChange: (project: ProjectInput) => void;
}

function Editor({
  project,
  onDone,
}: {
  project: ProjectInput;
  onDone: (p?: ProjectInput) => void;
}) {
  const form = useForm({
    resolver: zodResolver(ProjectFormSchema),
    defaultValues: toProjectForm(project),
  });
  const apply = form.handleSubmit((v) => onDone(toProjectBody(v)));
  return (
    <form onSubmit={apply} noValidate className="flex flex-col gap-3">
      <ProjectFields form={form} />
      <div className="flex justify-end gap-2">
        <Button variant="secondary" size="sm" onClick={() => onDone()}>
          Discard changes
        </Button>
        <Button type="submit" size="sm">
          Apply changes
        </Button>
      </div>
    </form>
  );
}

export function ProposedProject({ project, selected, onSelect, onChange }: Props) {
  const [editing, setEditing] = useState(false);
  if (editing) {
    return (
      <Editor
        project={project}
        onDone={(next) => {
          if (next) onChange(next);
          setEditing(false);
        }}
      />
    );
  }
  return (
    <div>
      <div className="flex items-start justify-between gap-2">
        <Checkbox
          label={project.name}
          checked={selected}
          onChange={(e) => onSelect(e.target.checked)}
        />
        <Button
          variant="link"
          size="sm"
          aria-label={`Edit proposal ${project.name}`}
          onClick={() => setEditing(true)}
        >
          Edit
        </Button>
      </div>
      <div className="ml-6 text-xs text-muted-foreground">
        <p>{[project.role, project.period].filter(Boolean).join(" · ")}</p>
        <p>{project.tech_stack?.join(", ")}</p>
        {project.description && <p className="whitespace-pre-wrap">{project.description}</p>}
      </div>
    </div>
  );
}
