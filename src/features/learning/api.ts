/** learning endpoints: the AI roadmap (gaps are deterministic) and learning activities. */
import { apiGet, apiList, apiSend } from "@/lib/api-client";
import type { LearningStatus, VerificationStatus } from "@/lib/constants";

export interface RoadmapItem {
  skill: string;
  activity: string;
  reason: string;
  estimated_hours: number | null;
  adopted_activity_id: string | null;
}

export interface Roadmap {
  id: string;
  items: RoadmapItem[];
  gaps: { skill: string; jobs: number }[];
  agent_run_id: string | null;
  created_at: string;
}

export interface LearningActivity {
  id: string;
  activity: string;
  skill: { id: string; name: string; verification_status: VerificationStatus } | null;
  status: LearningStatus;
  hours_spent: number;
  evidence: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ActivityInput {
  activity: string;
  skill_id: string | null;
  status: LearningStatus;
  hours_spent: number;
  evidence: string | null;
}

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
  update: (id: string, body: Partial<ActivityInput>) =>
    apiSend<LearningActivity>("patch", `/learning/activities/${id}`, body),
};
