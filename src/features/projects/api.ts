/** Projects and their AI proposals. Neither AI endpoint saves anything. */
import { apiGet, apiList, apiSend } from "@/lib/api-client";
import type { Schema } from "@/types/api";

export type Project = Schema<"ProjectResponse">;
export type ProjectInput = Schema<"ProjectCreate">;
export type ProjectPatch = Schema<"ProjectUpdate">;
export type ResumeProjects = Schema<"ResumeProjectsResponse">;
export type ProposedQuestion = Schema<"ProposedQuestion">;

export interface ProjectListParams {
  page: number;
  page_size: number;
  q?: string;
}

export const projectsApi = {
  list: (params: ProjectListParams, signal?: AbortSignal) =>
    apiList<Project>("/projects", { ...params }, signal),
  detail: (id: string, signal?: AbortSignal) =>
    apiGet<Project>(`/projects/${id}`, undefined, signal),
  create: (body: ProjectInput) => apiSend<Project>("post", "/projects", body),
  update: (id: string, body: ProjectPatch) => apiSend<Project>("patch", `/projects/${id}`, body),
  remove: (id: string) => apiSend<null>("delete", `/projects/${id}`),
  extractFromResume: (body: { filename: string; markdown: string }) =>
    apiSend<ResumeProjects>("post", "/career-profile/resume/extract-projects", body),
  generateQuestions: (id: string) =>
    apiSend<Schema<"QuestionProposalsResponse">>("post", `/projects/${id}/questions/generate`),
};
