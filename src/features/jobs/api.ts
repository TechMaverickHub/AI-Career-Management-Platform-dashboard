/** jobs endpoints. Scores are deterministic and computed by the backend; never here. */
import { apiGet, apiList, apiSend, apiSendFull } from "@/lib/api-client";
import type { JobStatus } from "@/lib/constants";
import type { Narrow, Schema } from "@/types/api";

type JobFields = { status: JobStatus; salary_type: "annual" | "monthly" | null };

export type CompanyRef = Schema<"CompanySummary">;
export type JobSummary = Narrow<Schema<"JobSummary">, JobFields>;
export type MatchScore = Schema<"MatchScoreResponse">;
export type JobSource = Schema<"JobSourceResponse">;
export type JobDetail = Narrow<Schema<"JobDetail">, JobFields>;
export type JobImport = Schema<"JobImportInput">;
export type JobPatch = Schema<"JobUpdate">;
export type JobFeed = Narrow<
  Schema<"JobFeedResponse">,
  { provider: "greenhouse" | "lever"; last_status: "never" | "ok" | "failed" }
>;
/** `feed_results` is an open object list in the contract; read its fields defensively. */
export type CollectionRun = Narrow<
  Schema<"CollectionRunResponse">,
  { status: "running" | "completed" | "partial" | "failed" }
>;
export type NamedCount = Schema<"CountResponse">;
export type MarketInsights = Schema<"MarketInsightsResponse">;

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
  /**
   * Returns the job; `meta.duplicate` is true when it was imported before. The OpenAPI schema
   * documents no response model for this route (backend gap, task 008).
   */
  import: (body: JobImport) => apiSendFull<JobDetail>("post", "/jobs/import", body),
  update: (id: string, body: JobPatch) => apiSend<JobDetail>("patch", `/jobs/${id}`, body),
  remove: (id: string) => apiSend<null>("delete", `/jobs/${id}`),
  evaluate: (id: string) => apiSend<MatchScore>("post", `/jobs/${id}/evaluate`),
  explain: (id: string) => apiSend<Schema<"ExplanationResponse">>("post", `/jobs/${id}/explain`),
  feeds: (signal?: AbortSignal) => apiGet<JobFeed[]>("/jobs/feeds", undefined, signal),
  createFeed: (body: Schema<"JobFeedCreate">) => apiSend<JobFeed>("post", "/jobs/feeds", body),
  updateFeed: (id: string, body: Schema<"JobFeedUpdate">) =>
    apiSend<JobFeed>("patch", `/jobs/feeds/${id}`, body),
  deleteFeed: (id: string) => apiSend<null>("delete", `/jobs/feeds/${id}`),
  refresh: () => apiSend<Schema<"RefreshResponse">>("post", "/jobs/refresh"),
  run: (id: string, signal?: AbortSignal) =>
    apiGet<CollectionRun>(`/jobs/collection-runs/${id}`, undefined, signal),
  insights: (signal?: AbortSignal) =>
    apiGet<MarketInsights>("/jobs/market-insights", undefined, signal),
};
