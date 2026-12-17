/**
 * recruiters endpoints. Contact details and messages stay in this local app; nothing here
 * contacts a recruiter. There is no single-recruiter GET: details come from the list row.
 */
import { apiList, apiSend } from "@/lib/api-client";
import type { ConfirmationStatus, InteractionType } from "@/lib/constants";
import type { CompanyRef } from "@/features/jobs/api";

export interface Recruiter {
  id: string;
  name: string;
  company: CompanyRef | null;
  email: string | null;
  phone: string | null;
  notes: string | null;
  last_contacted_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface RecruiterInput {
  name: string;
  company_name: string | null;
  email: string | null;
  phone: string | null;
  notes: string | null;
}

export interface ExtractedAction {
  type: "send_resume" | "schedule_call" | "share_details" | "apply" | "follow_up";
  due_date: string | null;
  evidence: string;
}

export interface Interaction {
  id: string;
  recruiter_id: string;
  interaction_type: InteractionType;
  message: string | null;
  interaction_date: string;
  next_follow_up: string | null;
  created_at: string;
  extracted_actions: ExtractedAction[];
  confirmation_status: ConfirmationStatus;
}

export interface InteractionInput {
  interaction_type: InteractionType;
  message: string | null;
  interaction_date: string | null;
  next_follow_up: string | null;
}

export interface RecruiterListParams {
  page: number;
  page_size: number;
  q?: string;
  company?: string;
  sort?: string;
}

export const recruitersApi = {
  list: (params: RecruiterListParams, signal?: AbortSignal) =>
    apiList<Recruiter>("/recruiters", { ...params }, signal),
  create: (body: RecruiterInput) => apiSend<Recruiter>("post", "/recruiters", body),
  update: (id: string, body: Partial<RecruiterInput>) =>
    apiSend<Recruiter>("patch", `/recruiters/${id}`, body),
  interactions: (id: string, params: { page: number; page_size: number }, signal?: AbortSignal) =>
    apiList<Interaction>(`/recruiters/${id}/interactions`, params, signal),
  addInteraction: (id: string, body: InteractionInput) =>
    apiSend<Interaction>("post", `/recruiters/${id}/interactions`, body),
  decideActions: (id: string, interactionId: string, decision: "confirm" | "dismiss") =>
    apiSend<Interaction>(
      "post",
      `/recruiters/${id}/interactions/${interactionId}/actions/${decision}`,
    ),
};
