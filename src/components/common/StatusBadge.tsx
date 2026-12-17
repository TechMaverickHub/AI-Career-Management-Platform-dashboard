/**
 * Status display per domain. Exhaustive maps: a new backend value is a type error here.
 * Labels keep "approved", "queued", "filled", "saved" and "verified" distinct (UI.md).
 */
import {
  CheckCircle2,
  Circle,
  CircleDot,
  Clock,
  Loader2,
  type LucideIcon,
  AlertTriangle,
  XCircle,
} from "lucide-react";
import { Badge, type Tone } from "@/components/ui/badge";
import { humanize } from "@/lib/formatters";
import type {
  ApplicationStatus,
  ConfirmationStatus,
  JobStatus,
  LearningStatus,
  MemoryStatus,
  Priority,
  RecommendationStatus,
  RunStatus,
  SyncStatus,
  UpdateStatus,
  VerificationStatus,
} from "@/lib/constants";

interface Meta {
  label: string;
  tone: Tone;
  icon?: LucideIcon;
}

const application: Record<ApplicationStatus, Meta> = {
  planned: { label: "Planned", tone: "neutral", icon: Circle },
  applied: { label: "Applied", tone: "info", icon: CircleDot },
  screening: { label: "Screening", tone: "info", icon: CircleDot },
  interview: { label: "Interview", tone: "accent", icon: CircleDot },
  offer: { label: "Offer", tone: "success", icon: CheckCircle2 },
  accepted: { label: "Accepted", tone: "success", icon: CheckCircle2 },
  rejected: { label: "Rejected", tone: "danger", icon: XCircle },
  withdrawn: { label: "Withdrawn", tone: "neutral", icon: XCircle },
};

const job: Record<JobStatus, Meta> = {
  new: { label: "New", tone: "accent" },
  active: { label: "Active", tone: "info" },
  applied: { label: "Applied", tone: "success" },
  archived: { label: "Archived", tone: "neutral" },
  expired: { label: "Expired", tone: "neutral" },
  manual_review: { label: "Manual review", tone: "warning" },
};

const recommendation: Record<RecommendationStatus, Meta> = {
  pending: { label: "Pending approval", tone: "warning", icon: Clock },
  approved: { label: "Approved", tone: "info", icon: CheckCircle2 },
  rejected: { label: "Rejected", tone: "danger", icon: XCircle },
  superseded: { label: "Superseded", tone: "neutral" },
  expired: { label: "Expired", tone: "neutral" },
};

const update: Record<UpdateStatus, Meta> = {
  draft: { label: "Draft", tone: "neutral" },
  validated: { label: "Validated", tone: "neutral" },
  pending_approval: { label: "Pending approval", tone: "warning", icon: Clock },
  approved: { label: "Approved, waiting", tone: "info", icon: Clock },
  queued: { label: "Queued for the helper", tone: "info", icon: Clock },
  local_revalidation: { label: "Helper checking", tone: "info", icon: Loader2 },
  ready_for_review: {
    label: "Filled in browser — review and Save",
    tone: "accent",
    icon: AlertTriangle,
  },
  user_saved: { label: "Saved by you, verifying", tone: "accent", icon: CircleDot },
  verified: { label: "Verified", tone: "success", icon: CheckCircle2 },
  rejected: { label: "Cancelled", tone: "neutral", icon: XCircle },
  expired: { label: "Expired", tone: "neutral" },
  stale: { label: "Stale — needs re-approval", tone: "warning" },
  failed: { label: "Failed", tone: "danger", icon: XCircle },
  manual_action_required: { label: "Action required", tone: "danger", icon: AlertTriangle },
};

const verification: Record<VerificationStatus, Meta> = {
  unverified: { label: "Learning / unverified", tone: "neutral" },
  verified: { label: "Verified", tone: "success", icon: CheckCircle2 },
};

const learning: Record<LearningStatus, Meta> = {
  planned: { label: "Planned", tone: "neutral" },
  in_progress: { label: "In progress", tone: "info" },
  completed: { label: "Completed", tone: "success", icon: CheckCircle2 },
  dropped: { label: "Dropped", tone: "neutral" },
};

const priority: Record<Priority, Meta> = {
  low: { label: "Low", tone: "neutral" },
  normal: { label: "Normal", tone: "info" },
  high: { label: "High", tone: "danger" },
};

const memory: Record<MemoryStatus, Meta> = {
  pending: { label: "Pending approval", tone: "warning" },
  active: { label: "Active", tone: "success" },
  rejected: { label: "Rejected", tone: "danger" },
  archived: { label: "Archived", tone: "neutral" },
  expired: { label: "Expired", tone: "neutral" },
};

const run: Record<RunStatus, Meta> = {
  running: { label: "Running", tone: "info", icon: Loader2 },
  completed: { label: "Completed", tone: "success", icon: CheckCircle2 },
  failed: { label: "Failed", tone: "danger", icon: XCircle },
  awaiting_approval: { label: "Awaiting approval", tone: "warning", icon: Clock },
};

const sync: Record<SyncStatus, Meta> = {
  pending: { label: "Pending", tone: "info" },
  synced: { label: "Synced", tone: "success" },
  conflict: { label: "Conflict", tone: "warning" },
  failed: { label: "Failed", tone: "danger" },
};

const confirmation: Record<ConfirmationStatus, Meta> = {
  none: { label: "No actions", tone: "neutral" },
  pending: { label: "Actions to confirm", tone: "warning" },
  confirmed: { label: "Confirmed", tone: "success" },
  dismissed: { label: "Dismissed", tone: "neutral" },
};

export const STATUS_MAPS = {
  application,
  job,
  recommendation,
  update,
  verification,
  learning,
  priority,
  memory,
  run,
  sync,
  confirmation,
} as const;

export type StatusDomain = keyof typeof STATUS_MAPS;

export function statusLabel(domain: StatusDomain, value: string): string {
  return (STATUS_MAPS[domain] as Record<string, Meta>)[value]?.label ?? humanize(value);
}

export function StatusBadge({ domain, value }: { domain: StatusDomain; value: string }) {
  // Values arrive from the network: an unknown one renders readably instead of blank.
  const meta = (STATUS_MAPS[domain] as Record<string, Meta>)[value] ?? {
    label: humanize(value),
    tone: "neutral" as const,
  };
  const Icon = meta.icon;
  return (
    <Badge tone={meta.tone}>
      {Icon && <Icon className="h-3 w-3" aria-hidden />}
      {meta.label}
    </Badge>
  );
}
