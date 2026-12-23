/** Question bank endpoints. The revision schedule (box, due_on) is owned by the backend. */
import { apiList, apiSend } from "@/lib/api-client";
import type { Schema } from "@/types/api";

export type Question = Schema<"QuestionResponse">;
export type QuestionInput = Schema<"QuestionCreate">;
export type QuestionPatch = Schema<"QuestionUpdate">;
export type ReviewResult = Schema<"ReviewRequest">["result"];

export interface QuestionListParams {
  page: number;
  page_size: number;
  due?: "true";
  q?: string;
  skill_id?: string;
  interview_id?: string;
  project_id?: string;
  sort?: string;
}

export const questionsApi = {
  list: (params: QuestionListParams, signal?: AbortSignal) =>
    apiList<Question>("/questions", { ...params }, signal),
  create: (body: QuestionInput) => apiSend<Question>("post", "/questions", body),
  update: (id: string, body: QuestionPatch) => apiSend<Question>("patch", `/questions/${id}`, body),
  remove: (id: string) => apiSend<null>("delete", `/questions/${id}`),
  review: (id: string, result: ReviewResult) =>
    apiSend<Question>("post", `/questions/${id}/review`, { result }),
};
