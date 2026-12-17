/** jobs endpoints. Scores are deterministic and computed by the backend; never here. */
import { apiGet, apiList, apiSend, apiSendFull } from "@/lib/api-client";
import type { JobStatus } from "@/lib/constants";
import type { MatchBand } from "@/components/common/layout-parts";

export interface CompanyRef {
  id: string;
  name: string;
  website: string | null;
  industry: string | null;
}

export interface JobSummary {
  id: string;
  title: string;
  company: CompanyRef;
  location: string | null;
  experience_min: number | null;
  experience_max: number | null;
  salary_min: number | null;
  salary_max: number | null;
  salary_type: "annual" | "monthly" | null;
  employment_type: string | null;
  job_url: string | null;
  status: JobStatus;
  published_at: string | null;
  collected_at: string;
  expires_at: string | null;
  match_score: number | null;
}

export interface MatchScore {
  id: string;
  job_id: string;
  overall_score: number;
  band: MatchBand;
  is_stretch: boolean;
  technical_fit: number;
  experience_fit: number;
  role_relevance: number;
  location_fit: number;
  salary_fit: number;
  company_quality: number;
  matched_skills: string[];
  missing_skills: string[];
  uncertainty: { factor: string; reason: string }[];
  explanation: string | null;
  scoring_model_version: string;
  evaluated_at: string;
}

export interface JobSource {
  source_name: string;
  source_url: string | null;
  first_seen_at: string;
  last_seen_at: string;
}

export interface JobDetail extends JobSummary {
  description: string;
  sources: JobSource[];
  latest_match: MatchScore | null;
  created_at: string;
  updated_at: string;
}

export interface JobImport {
  title: string;
  company_name: string;
  description: string;
  company_website?: string | null;
  company_industry?: string | null;
  location?: string | null;
  experience_min?: number | null;
  experience_max?: number | null;
  salary_min?: number | null;
  salary_max?: number | null;
  salary_type?: "annual" | "monthly" | null;
  employment_type?: string | null;
  job_url?: string | null;
}

export interface JobFeed {
  id: string;
  provider: "greenhouse" | "lever";
  board: string;
  company_name: string;
  enabled: boolean;
  last_collected_at: string | null;
  last_status: "never" | "ok" | "failed";
  last_error: string | null;
  created_at: string;
  updated_at: string;
}

export interface CollectionRun {
  id: string;
  status: "running" | "completed" | "partial" | "failed";
  started_at: string;
  completed_at: string | null;
  feed_results: {
    feed_id: string;
    provider: string;
    board: string;
    status: string;
    error: string | null;
    fetched: number;
    created: number;
    seen: number;
  }[];
  expired: number;
  archived: number;
}

export interface NamedCount {
  name: string;
  jobs: number;
}

export interface MarketInsights {
  open_jobs: number;
  new_last_7_days: number;
  top_skills: NamedCount[];
  top_locations: NamedCount[];
  top_companies: NamedCount[];
  by_source: NamedCount[];
}

export interface JobListParams {
  page: number;
  page_size: number;
  q?: string;
  company?: string;
  location?: string;
  status?: string;
  min_score?: string;
  sort?: string;
}

export const jobsApi = {
  list: (params: JobListParams, signal?: AbortSignal) =>
    apiList<JobSummary>("/jobs", { ...params }, signal),
  recommendations: (params: { page: number; page_size: number }, signal?: AbortSignal) =>
    apiList<JobSummary>("/jobs/recommendations", params, signal),
  detail: (id: string, signal?: AbortSignal) => apiGet<JobDetail>(`/jobs/${id}`, undefined, signal),
  /** 201 new job, 200 with `meta.duplicate: true` when it was imported before. */
  import: (body: JobImport) => apiSendFull<JobDetail>("post", "/jobs/import", body),
  evaluate: (id: string) => apiSend<MatchScore>("post", `/jobs/${id}/evaluate`),
  explain: (id: string) =>
    apiSend<{ run_id: string; score: MatchScore }>("post", `/jobs/${id}/explain`),
  feeds: (signal?: AbortSignal) => apiGet<JobFeed[]>("/jobs/feeds", undefined, signal),
  createFeed: (body: { provider: string; board: string; company_name: string }) =>
    apiSend<JobFeed>("post", "/jobs/feeds", body),
  updateFeed: (id: string, body: { company_name?: string; enabled?: boolean }) =>
    apiSend<JobFeed>("patch", `/jobs/feeds/${id}`, body),
  deleteFeed: (id: string) => apiSend<null>("delete", `/jobs/feeds/${id}`),
  refresh: () => apiSend<{ run_id: string }>("post", "/jobs/refresh"),
  run: (id: string, signal?: AbortSignal) =>
    apiGet<CollectionRun>(`/jobs/collection-runs/${id}`, undefined, signal),
  insights: (signal?: AbortSignal) =>
    apiGet<MarketInsights>("/jobs/market-insights", undefined, signal),
};
