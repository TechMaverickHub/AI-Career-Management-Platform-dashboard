/** learning endpoints: the AI roadmap (gaps are deterministic) and learning activities. */
import { apiGet, apiList, apiSend } from "@/lib/api-client";
import type { LearningStatus, VerificationStatus } from "@/lib/constants";
import type { Narrow, Schema } from "@/types/api";

export type RoadmapItem = Schema<"RoadmapItemResponse">;
export type Roadmap = Schema<"RoadmapResponse">;
export type LearningActivity = Narrow<
  Schema<"LearningActivityResponse">,
  {
    status: LearningStatus;
    skill: Narrow<Schema<"SkillReference">, { verification_status: VerificationStatus }> | null;
  }
>;
/** The dialog always sends these fields; `completed_at` is set by the backend. */
export type ActivityInput = Required<
  Pick<
    Schema<"LearningActivityCreate">,
    "activity" | "skill_id" | "status" | "hours_spent" | "evidence"
  >
>;
export type ActivityPatch = Schema<"LearningActivityUpdate">;

export interface ActivityListParams {
  page: number;
  page_size: number;
  status?: string;
  skill_id?: string;
  sort?: string;
}

export const learningApi = {
  roadmap: (signal?: AbortSignal) => apiGet<Roadmap>("/learning/roadmap", undefined, signal),
  generate: () => apiSend<Roadmap>("post", "/learning/roadmap/generate"),
  /** Positions are 1-based. */
  adopt: (roadmapId: string, position: number) =>
    apiSend<{ roadmap: Roadmap; activity: LearningActivity }>(
      "post",
      `/learning/roadmap/${roadmapId}/items/${position}/adopt`,
    ),
  activities: (params: ActivityListParams, signal?: AbortSignal) =>
    apiList<LearningActivity>("/learning/activities", { ...params }, signal),
  create: (body: ActivityInput) => apiSend<LearningActivity>("post", "/learning/activities", body),
  update: (id: string, body: ActivityPatch) =>
    apiSend<LearningActivity>("patch", `/learning/activities/${id}`, body),
};
