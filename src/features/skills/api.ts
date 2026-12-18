/** skills endpoints. Verification needs evidence; the UI never marks a skill verified itself. */
import { apiList, apiSend } from "@/lib/api-client";
import type { SkillProficiency, VerificationStatus } from "@/lib/constants";
import type { Narrow, Schema } from "@/types/api";

type SkillFields = {
  proficiency: SkillProficiency | null;
  verification_status: VerificationStatus;
};

export type Skill = Narrow<Schema<"SkillResponse">, SkillFields>;
export type VerifiedSkill = Narrow<Schema<"VerifiedSkillResponse">, SkillFields>;
export type SkillInput = Schema<"SkillCreate">;
export type SkillPatch = Schema<"SkillUpdate">;
export type EvidenceInput = Schema<"EvidenceCreate">;

/** Backend `POST /career-profile/resume/extract-skills` (not in the generated schema yet). */
export interface ExtractedSkill {
  name: string;
  category: string | null;
  proficiency: SkillProficiency | null;
  evidence_excerpt: string | null;
}
export interface ResumeExtraction {
  skills: ExtractedSkill[];
  truncated: boolean;
}

export interface SkillListParams {
  page: number;
  page_size: number;
  q?: string;
  category?: string;
  verification_status?: string;
  sort?: string;
}

export const skillsApi = {
  list: (params: SkillListParams, signal?: AbortSignal) =>
    apiList<Skill>("/skills", { ...params }, signal),
  create: (body: SkillInput) => apiSend<Skill>("post", "/skills", body),
  update: (id: string, body: SkillPatch) => apiSend<Skill>("patch", `/skills/${id}`, body),
  extractFromResume: (body: { filename: string; markdown: string }) =>
    apiSend<ResumeExtraction>("post", "/career-profile/resume/extract-skills", body),
  verify: (id: string, body: EvidenceInput) =>
    apiSend<VerifiedSkill>("post", `/skills/${id}/verify`, body),
};
