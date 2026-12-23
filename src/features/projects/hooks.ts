import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  projectsApi,
  type ProjectInput,
  type ProjectListParams,
  type ProjectPatch,
} from "@/features/projects/api";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { queryKeys } from "@/lib/query-keys";
import { saveEach } from "@/lib/save-each";

export function useProjects(params: ProjectListParams) {
  return useQuery({
    queryKey: queryKeys.projects.list({ ...params }),
    queryFn: ({ signal }) => projectsApi.list(params, signal),
    placeholderData: keepPreviousData,
  });
}

export function useProject(id: string) {
  return useQuery({
    queryKey: queryKeys.projects.detail(id),
    queryFn: ({ signal }) => projectsApi.detail(id, signal),
  });
}

export function useCreateProject() {
  return useApiMutation({
    mutationFn: (body: ProjectInput) => projectsApi.create(body),
    invalidate: [queryKeys.projects.all],
    success: "Project added",
    silentErrors: true,
  });
}

export function useUpdateProject(id: string) {
  return useApiMutation({
    mutationFn: (body: ProjectPatch) => projectsApi.update(id, body),
    invalidate: [queryKeys.projects.all],
    success: "Project saved",
    silentErrors: true,
  });
}

/** Refreshes lists only: refetching the deleted project's detail would just 404. */
export function useDeleteProject() {
  return useApiMutation({
    mutationFn: (id: string) => projectsApi.remove(id),
    invalidate: [queryKeys.projects.lists(), queryKeys.questions.all],
    success: "Project deleted",
  });
}

export function useImportProjects() {
  return useApiMutation({
    mutationFn: (projects: ProjectInput[]) => saveEach(projects, projectsApi.create),
    invalidate: [queryKeys.projects.all],
    silentErrors: true,
  });
}

/** One-shot previews: nothing is saved, so no query is invalidated. */
export function useExtractResumeProjects() {
  return useApiMutation({
    mutationFn: (body: { filename: string; markdown: string }) =>
      projectsApi.extractFromResume(body),
    silentErrors: true,
  });
}

export function useGenerateQuestions(projectId: string) {
  return useApiMutation({
    mutationFn: () => projectsApi.generateQuestions(projectId),
    silentErrors: true,
  });
}
