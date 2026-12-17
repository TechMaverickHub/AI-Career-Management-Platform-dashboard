/** skills endpoints. Verification needs evidence; the UI never marks a skill verified itself. */
import { apiList, apiSend } from "@/lib/api-client";
import type { SkillProficiency, VerificationStatus } from "@/lib/constants";

export interface Skill {
  id: string;
  name: string;
  category: string | null;
  proficiency: SkillProficiency | null;
  verification_status: VerificationStatus;
  evidence_count: number;
  last_assessed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface SkillEvidence {
  id: string;
  source_type: string;
  source_reference: string | null;
  evidence_description: string;
  verified_at: string;
}

export interface SkillInput {
  name: string;
  category: string | null;
  proficiency: SkillProficiency | null;
}

export interface EvidenceInput {
  source_type: string;
  source_reference: string | null;
  evidence_description: string;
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
  update: (id: string, body: Partial<SkillInput>) => apiSend<Skill>("patch", `/skills/${id}`, body),
  verify: (id: string, body: EvidenceInput) =>
    apiSend<Skill & { evidence: SkillEvidence[] }>("post", `/skills/${id}/verify`, body),
};
