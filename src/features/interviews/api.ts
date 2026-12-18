/** interviews endpoints, including AI preparation (stored; newest is current). */
import { apiGet, apiList, apiSend } from "@/lib/api-client";
import type { ApplicationStatus, InterviewType } from "@/lib/constants";
import type { Narrow, Schema } from "@/types/api";

export type Interview = Narrow<
  Schema<"InterviewResponse">,
  {
    interview_type: InterviewType;
    application: Narrow<Schema<"ApplicationReference">, { status: ApplicationStatus }>;
  }
>;
/** The form always sends every field. */
export type InterviewInput = Required<Omit<Schema<"InterviewCreate">, "application_id">>;
export type InterviewPatch = Schema<"InterviewUpdate">;
export type Preparation = Schema<"PreparationResponse">;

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
  create: (body: Schema<"InterviewCreate">) => apiSend<Interview>("post", "/interviews", body),
  update: (id: string, body: InterviewPatch) =>
    apiSend<Interview>("patch", `/interviews/${id}`, body),
  prepare: (id: string) => apiSend<Preparation>("post", `/interviews/${id}/prepare`),
  preparation: (id: string, signal?: AbortSignal) =>
    apiGet<Preparation>(`/interviews/${id}/preparation`, undefined, signal),
};
