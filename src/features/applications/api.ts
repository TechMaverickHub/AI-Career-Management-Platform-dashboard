/** applications endpoints. An application is recorded, never submitted, by the API. */
import { apiGet, apiList, apiSend } from "@/lib/api-client";
import type { ApplicationStatus } from "@/lib/constants";
import type { Narrow, Schema } from "@/types/api";

/** `allowed_statuses`: the transitions the backend allows from `status`. */
export type Application = Narrow<
  Schema<"ApplicationResponse">,
  { status: ApplicationStatus; allowed_statuses: ApplicationStatus[] }
>;
export type ApplicationCreate = Schema<"ApplicationCreate">;
export type ApplicationPatch = Schema<"ApplicationUpdate">;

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
