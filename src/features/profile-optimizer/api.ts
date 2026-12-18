/**
 * profile-optimizer endpoints. The dashboard only decides (approve, reject, edit, alternative)
 * and records what the user did on Naukri (saved, retry, cancel). Helper-owned queue calls
 * (next, start, filled, verification, challenge, fail) are never made from here.
 */
import { apiGet, apiList, apiSend } from "@/lib/api-client";
import type { RecommendationSection, RecommendationStatus, UpdateStatus } from "@/lib/constants";
import type { Narrow, Schema } from "@/types/api";

type RecommendationFields = { section: RecommendationSection; status: RecommendationStatus };

export type Recommendation = Narrow<Schema<"RecommendationResponse">, RecommendationFields>;
export type Decision = Schema<"DecisionResponse">;
export type RecommendationDetail = Narrow<
  Schema<"RecommendationDetail">,
  RecommendationFields & {
    update: Narrow<Schema<"UpdateQueueSummary">, { status: UpdateStatus }> | null;
  }
>;
export type Verification = Schema<"VerificationResponse">;
export type ProfileUpdate = Narrow<
  Schema<"UpdateResponse">,
  { section: "key_skills" | "headline"; status: UpdateStatus }
>;
export type EvaluateResult = Narrow<Schema<"EvaluationResponse">, { created: Recommendation[] }>;

export interface RecommendationParams {
  page: number;
  page_size: number;
  status?: string;
  section?: string;
}

const base = "/profile-optimizer";

export const optimizerApi = {
  evaluate: () => apiSend<EvaluateResult>("post", `${base}/evaluate`),
  recommendations: (params: RecommendationParams, signal?: AbortSignal) =>
    apiList<Recommendation>(`${base}/recommendations`, { ...params }, signal),
  recommendation: (id: string, signal?: AbortSignal) =>
    apiGet<RecommendationDetail>(`${base}/recommendations/${id}`, undefined, signal),
  approve: (id: string) =>
    apiSend<RecommendationDetail>("post", `${base}/recommendations/${id}/approve`),
  reject: (id: string) =>
    apiSend<RecommendationDetail>("post", `${base}/recommendations/${id}/reject`),
  edit: (id: string, suggested_content: string) =>
    apiSend<RecommendationDetail>("post", `${base}/recommendations/${id}/edit`, {
      suggested_content,
    } satisfies Schema<"EditInput">),
  alternative: (id: string) =>
    apiSend<RecommendationDetail>("post", `${base}/recommendations/${id}/alternative`),
  updates: (params: { page: number; page_size: number; status?: string }, signal?: AbortSignal) =>
    apiList<ProfileUpdate>(`${base}/updates`, { ...params }, signal),
  markSaved: (id: string) => apiSend<ProfileUpdate>("post", `${base}/updates/${id}/saved`),
  retry: (id: string) => apiSend<ProfileUpdate>("post", `${base}/updates/${id}/retry`),
  cancel: (id: string) => apiSend<ProfileUpdate>("post", `${base}/updates/${id}/cancel`),
};

/** Which user actions each update status allows (mirrors the backend transition table). */
export const UPDATE_USER_ACTIONS: Record<"saved" | "retry" | "cancel", readonly UpdateStatus[]> = {
  saved: ["ready_for_review"],
  retry: ["manual_action_required", "failed"],
  cancel: ["approved", "queued", "ready_for_review", "manual_action_required"],
};

export const SECTION_LABELS: Record<RecommendationSection, string> = {
  headline: "Headline",
  key_skills: "Key skills",
  verified_skill: "Verified skill change",
  career_memory: "Career memory",
};
