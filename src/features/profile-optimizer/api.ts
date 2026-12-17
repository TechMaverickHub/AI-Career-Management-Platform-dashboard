/**
 * profile-optimizer endpoints. The dashboard only decides (approve, reject, edit, alternative)
 * and records what the user did on Naukri (saved, retry, cancel). Helper-owned queue calls
 * (next, start, filled, verification, challenge, fail) are never made from here.
 */
import { apiGet, apiList, apiSend } from "@/lib/api-client";
import type { RecommendationSection, RecommendationStatus, UpdateStatus } from "@/lib/constants";

export interface Recommendation {
  id: string;
  section: RecommendationSection;
  original_content: string | null;
  suggested_content: string | null;
  reason: string | null;
  supporting_evidence: unknown;
  confidence: number | null;
  status: RecommendationStatus;
  prompt_version: string | null;
  entity_type: string | null;
  entity_id: string | null;
  proposed_changes: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
  expires_at: string | null;
}

export interface Decision {
  decision: "approved" | "rejected" | "edited";
  edited_content: string | null;
  decided_at: string;
  decided_by: string;
}

export interface RecommendationDetail extends Recommendation {
  decisions: Decision[];
  update: { id: string; status: UpdateStatus; queued_at: string | null; created_at: string } | null;
}

export interface Verification {
  id: string;
  screenshot_sha256: string;
  screenshot_ref: string | null;
  content_matched: boolean;
  captured_at: string;
  created_at: string;
}

export interface ProfileUpdate {
  id: string;
  recommendation_id: string;
  section: "key_skills" | "headline";
  approved_content: string;
  status: UpdateStatus;
  queued_at: string | null;
  created_at: string;
  processed_at: string | null;
  failure_reason: string | null;
  verifications: Verification[];
}

export interface EvaluateResult {
  created: Recommendation[];
  superseded: number | unknown[];
  unchanged: number | unknown[];
  missing_profile_fields: string[];
}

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
    }),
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
