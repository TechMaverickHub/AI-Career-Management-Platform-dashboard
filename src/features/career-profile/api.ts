/** career-profile endpoints. */
import { apiGet, apiList, apiSendFull } from "@/lib/api-client";

export interface CareerProfile {
  id: string;
  target_roles: string[];
  experience_years: number | null;
  preferred_locations: string[];
  preferred_company_types: string[];
  current_salary: number | null;
  expected_salary: number | null;
  career_goals: string | null;
  created_at: string;
  updated_at: string;
}

export type CareerProfileInput = Omit<CareerProfile, "id" | "created_at" | "updated_at">;

export interface ProfileSnapshot {
  id: string;
  profile_version: number;
  source: string;
  captured_at: string;
  sanitized_content: {
    target_roles?: string[];
    experience_years?: number | null;
    preferred_locations?: string[];
    preferred_company_types?: string[];
    career_goals?: string | null;
  };
}

export const careerProfileApi = {
  get: (signal?: AbortSignal) => apiGet<CareerProfile>("/career-profile", undefined, signal),
  /** Full replacement; `meta.snapshot_version` is null when nothing changed. */
  put: (body: CareerProfileInput) => apiSendFull<CareerProfile>("put", "/career-profile", body),
  snapshots: (params: { page: number; page_size: number }, signal?: AbortSignal) =>
    apiList<ProfileSnapshot>("/career-profile/snapshots", params, signal),
};
