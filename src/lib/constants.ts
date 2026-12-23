/** Backend enum values (api-spec.md of the backend). Display mapping lives in status.tsx. */

export const APPLICATION_STATUSES = [
  "planned",
  "applied",
  "screening",
  "interview",
  "offer",
  "accepted",
  "rejected",
  "withdrawn",
] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export const JOB_STATUSES = [
  "new",
  "active",
  "applied",
  "archived",
  "expired",
  "manual_review",
] as const;
export type JobStatus = (typeof JOB_STATUSES)[number];

export const RECOMMENDATION_STATUSES = [
  "pending",
  "approved",
  "rejected",
  "superseded",
  "expired",
] as const;
export type RecommendationStatus = (typeof RECOMMENDATION_STATUSES)[number];

export const RECOMMENDATION_SECTIONS = [
  "key_skills",
  "headline",
  "verified_skill",
  "career_memory",
] as const;
export type RecommendationSection = (typeof RECOMMENDATION_SECTIONS)[number];

export const UPDATE_STATUSES = [
  "draft",
  "validated",
  "pending_approval",
  "approved",
  "queued",
  "local_revalidation",
  "ready_for_review",
  "user_saved",
  "verified",
  "rejected",
  "expired",
  "stale",
  "failed",
  "manual_action_required",
] as const;
export type UpdateStatus = (typeof UPDATE_STATUSES)[number];

export const SKILL_PROFICIENCIES = ["beginner", "intermediate", "advanced", "expert"] as const;
export type SkillProficiency = (typeof SKILL_PROFICIENCIES)[number];
export const VERIFICATION_STATUSES = ["unverified", "verified"] as const;
export type VerificationStatus = (typeof VERIFICATION_STATUSES)[number];
export const EVIDENCE_SOURCE_TYPES = [
  "certificate",
  "project",
  "work_experience",
  "assessment",
  "publication",
  "other",
] as const;

export const LEARNING_STATUSES = ["planned", "in_progress", "completed", "dropped"] as const;
export type LearningStatus = (typeof LEARNING_STATUSES)[number];

export const INTERVIEW_TYPES = [
  "phone_screen",
  "technical",
  "system_design",
  "behavioral",
  "hr",
  "managerial",
  "take_home",
  "other",
] as const;
export type InterviewType = (typeof INTERVIEW_TYPES)[number];

export const INTERACTION_TYPES = ["email", "call", "message", "meeting", "other"] as const;
export type InteractionType = (typeof INTERACTION_TYPES)[number];
export const CONFIRMATION_STATUSES = ["none", "pending", "confirmed", "dismissed"] as const;
export type ConfirmationStatus = (typeof CONFIRMATION_STATUSES)[number];

export const PRIORITIES = ["low", "normal", "high"] as const;
export type Priority = (typeof PRIORITIES)[number];
export const NOTIFICATION_TYPES = [
  "follow_up_due",
  "interview_upcoming",
  "naukri_action_required",
] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export const MEMORY_STATUSES = ["pending", "active", "rejected", "archived", "expired"] as const;
export type MemoryStatus = (typeof MEMORY_STATUSES)[number];
export const MEMORY_KINDS = ["goal", "preference", "constraint", "fact"] as const;
export type MemoryKind = (typeof MEMORY_KINDS)[number];

export const RUN_STATUSES = ["running", "completed", "failed", "awaiting_approval"] as const;
export type RunStatus = (typeof RUN_STATUSES)[number];

export const SYNC_STATUSES = ["pending", "synced", "conflict", "failed"] as const;
export type SyncStatus = (typeof SYNC_STATUSES)[number];

export const FEED_PROVIDERS = ["greenhouse", "lever"] as const;
export type FeedProvider = (typeof FEED_PROVIDERS)[number];
export const EMPLOYMENT_TYPES = [
  "full_time",
  "part_time",
  "contract",
  "internship",
  "temporary",
] as const;
export type EmploymentType = (typeof EMPLOYMENT_TYPES)[number];
export const LLM_PROVIDERS = ["groq", "ollama", "openrouter"] as const;
export type LlmProvider = (typeof LLM_PROVIDERS)[number];
export const PROVIDER_NAMES: Record<LlmProvider, string> = {
  groq: "Groq",
  ollama: "Ollama",
  openrouter: "OpenRouter",
};
/** The contract types a stored provider loosely; an unknown one reads as the default. */
export const asProvider = (value: string): LlmProvider =>
  LLM_PROVIDERS.find((p) => p === value) ?? "groq";
