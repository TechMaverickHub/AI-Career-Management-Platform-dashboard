/** applications endpoints. An application is recorded, never submitted, by the API. */
import { apiGet, apiList, apiSend } from "@/lib/api-client";
import type { ApplicationStatus } from "@/lib/constants";
import type { CompanyRef } from "@/features/jobs/api";

export interface Application {
  id: string;
  job_id: string | null;
  company: CompanyRef;
  role: string;
  status: ApplicationStatus;
  /** Present on the detail response; the transitions the backend allows from `status`. */
  allowed_statuses?: ApplicationStatus[];
  application_date: string | null;
  next_follow_up: string | null;
  resume_version: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export type ApplicationCreate =
  | {
      job_id: string;
      role?: string;
      status?: ApplicationStatus;
      next_follow_up?: string | null;
      notes?: string | null;
    }
  | {
      company_name: string;
      role: string;
      status?: ApplicationStatus;
      application_date?: string | null;
      next_follow_up?: string | null;
      resume_version?: string | null;
      notes?: string | null;
    };

export interface ApplicationPatch {
  role?: string;
  status?: ApplicationStatus;
  application_date?: string | null;
  next_follow_up?: string | null;
  resume_version?: string | null;
  notes?: string | null;
}

export interface ApplicationListParams {
  page: number;
  page_size: number;
  status?: string;
  company?: string;
  follow_up_due?: string;
  sort?: string;
}

export const applicationsApi = {
  list: (params: ApplicationListParams, signal?: AbortSignal) =>
    apiList<Application>("/applications", { ...params }, signal),
  detail: (id: string, signal?: AbortSignal) =>
    apiGet<Application>(`/applications/${id}`, undefined, signal),
  create: (body: ApplicationCreate) => apiSend<Application>("post", "/applications", body),
  update: (id: string, body: ApplicationPatch) =>
    apiSend<Application>("patch", `/applications/${id}`, body),
  remove: (id: string) => apiSend<null>("delete", `/applications/${id}`),
};
