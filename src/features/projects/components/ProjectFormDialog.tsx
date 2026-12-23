import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import type { Project } from "@/features/projects/api";
import { ProjectFields } from "@/features/projects/components/ProjectFields";
import { useCreateProject, useUpdateProject } from "@/features/projects/hooks";
import {
  PROJECT_FIELDS,
  ProjectFormSchema,
  projectPatch,
  toProjectBody,
  toProjectForm,
} from "@/features/projects/project-form";
import { applyServerErrors } from "@/lib/form-errors";

/** Mount only while open so the form always starts from the current project. */
export function ProjectFormDialog({
  project,
  onClose,
}: {
  project: Project | null;
  onClose: () => void;
}) {
  const create = useCreateProject();
  const update = useUpdateProject(project?.id ?? "");
  const original = toProjectForm(project ?? undefined);
  const form = useForm({ resolver: zodResolver(ProjectFormSchema), defaultValues: original });

  const onSubmit = form.handleSubmit((v) => {
    const options = {
      onSuccess: onClose,
      onError: (e: unknown) => applyServerErrors(e, form.setError, PROJECT_FIELDS),
    };
    if (!project) return create.mutate(toProjectBody(v), options);
    const body = projectPatch(v, original);
    if (Object.keys(body).length === 0) return onClose();
    update.mutate(body, options);
  });

  return (
    <Dialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={project ? "Edit project" : "Add project"}
      className="max-w-2xl"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="project-form" loading={create.isPending || update.isPending}>
            {project ? "Save" : "Add project"}
          </Button>
        </>
      }
    >
      <form id="project-form" onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <ProjectFields form={form} />
      </form>
    </Dialog>
  );
}
