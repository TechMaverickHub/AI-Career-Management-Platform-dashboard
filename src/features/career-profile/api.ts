/** career-profile endpoints. */
import { apiGet, apiList, apiSendFull } from "@/lib/api-client";
import type { Schema } from "@/types/api";

export type CareerProfile = Schema<"CareerProfileResponse">;
/** PUT is a full replacement, so every field is sent. */
export type CareerProfileInput = Required<Schema<"CareerProfileInput">>;
/** `sanitized_content` is an open object in the contract; read its fields defensively. */
export type ProfileSnapshot = Schema<"ProfileSnapshotResponse">;

export const careerProfileApi = {
  get: (signal?: AbortSignal) => apiGet<CareerProfile>("/career-profile", undefined, signal),
  /** `meta.snapshot_version` is null when nothing changed. */
  put: (body: CareerProfileInput) => apiSendFull<CareerProfile>("put", "/career-profile", body),
  snapshots: (params: { page: number; page_size: number }, signal?: AbortSignal) =>
    apiList<ProfileSnapshot>("/career-profile/snapshots", params, signal),
};
