/**
 * recruiters endpoints. Contact details and messages stay in this local app; nothing here
 * contacts a recruiter. There is no single-recruiter GET: details come from the list row.
 */
import { apiList, apiSend } from "@/lib/api-client";
import type { ConfirmationStatus, InteractionType } from "@/lib/constants";
import type { Narrow, Schema } from "@/types/api";

export type Recruiter = Schema<"RecruiterResponse">;
export type RecruiterInput = Schema<"RecruiterCreate">;
export type RecruiterPatch = Schema<"RecruiterUpdate">;
export type ExtractedAction = Schema<"ExtractedAction">;
export type Interaction = Narrow<
  Schema<"InteractionResponse">,
  { interaction_type: InteractionType; confirmation_status: ConfirmationStatus }
>;
export type InteractionInput = Schema<"InteractionCreate">;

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
  update: (id: string, body: RecruiterPatch) =>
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
