/** interviews endpoints, including AI preparation (stored; newest is current). */
import { apiGet, apiList, apiSend } from "@/lib/api-client";
import type { ApplicationStatus, InterviewType } from "@/lib/constants";
import type { CompanyRef } from "@/features/jobs/api";

export interface Interview {
  id: string;
  application: { id: string; role: string; status: ApplicationStatus; company: CompanyRef };
  round: number;
  interview_type: InterviewType;
  scheduled_at: string | null;
  feedback: string | null;
  strengths: string[];
  weaknesses: string[];
  next_actions: string[];
  created_at: string;
  updated_at: string;
}

export interface InterviewInput {
  round: number;
  interview_type: InterviewType;
  scheduled_at: string | null;
  feedback: string | null;
  strengths: string[];
  weaknesses: string[];
  next_actions: string[];
}

export interface Preparation {
  id: string;
  interview_id: string;
  focus_areas: { topic: string; reason: string; skill: string | null }[];
  questions: { question: string; kind: string; tips: string | null }[];
  questions_to_ask: string[];
  agent_run_id: string | null;
  created_at: string;
}

export interface InterviewListParams {
  page: number;
  page_size: number;
  application_id?: string;
  interview_type?: string;
  upcoming?: string;
  sort?: string;
}

export const interviewsApi = {
  list: (params: InterviewListParams, signal?: AbortSignal) =>
    apiList<Interview>("/interviews", { ...params }, signal),
  detail: (id: string, signal?: AbortSignal) =>
    apiGet<Interview>(`/interviews/${id}`, undefined, signal),
  create: (body: InterviewInput & { application_id: string }) =>
    apiSend<Interview>("post", "/interviews", body),
  update: (id: string, body: Partial<InterviewInput>) =>
    apiSend<Interview>("patch", `/interviews/${id}`, body),
  prepare: (id: string) => apiSend<Preparation>("post", `/interviews/${id}/prepare`),
  preparation: (id: string, signal?: AbortSignal) =>
    apiGet<Preparation>(`/interviews/${id}/preparation`, undefined, signal),
};
