import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog, Dialog } from "@/components/ui/dialog";
import { Field, Textarea } from "@/components/ui/form";
import { StatusBadge } from "@/components/common/StatusBadge";
import { SECTION_LABELS, type Recommendation } from "@/features/profile-optimizer/api";
import {
  ContentCompare,
  EvidenceList,
} from "@/features/profile-optimizer/components/ContentCompare";
import { useDecision, useEditRecommendation } from "@/features/profile-optimizer/hooks";
import { errorDetail, errorMessage } from "@/lib/errors";
import { formatDate, formatRelative } from "@/lib/formatters";
import { useIsOffline } from "@/store/network-store";

const NAUKRI_SECTIONS = new Set(["headline", "key_skills"]);

function approveEffect(r: Recommendation): string {
  if (NAUKRI_SECTIONS.has(r.section)) {
    return "Approving queues this content for your Naukri profile. The helper types a headline in for you (key skills you type yourself), but nothing is saved until you click Save on Naukri yourself.";
  }
  if (r.section === "verified_skill")
    return "Approving applies this change to your verified skill now.";
  return "Approving makes this a durable fact the assistant can use.";
}

/** Structured changes (skills, memory) have no free text to compare; show the proposed fields. */
function suggestedText(r: Recommendation): string | null {
  if (r.suggested_content) return r.suggested_content;
  if (!r.proposed_changes) return null;
  return Object.entries(r.proposed_changes)
    .map(([k, v]) => `${k.replace(/_/g, " ")}: ${String(v)}`)
    .join("\n");
}

function EditDialog({
  rec,
  open,
  onOpenChange,
}: {
  rec: Recommendation;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const edit = useEditRecommendation();
  const [text, setText] = useState(rec.suggested_content ?? "");
  const max = rec.section === "headline" ? 250 : 2000;
  const tooLong = text.length > max;
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={`Edit ${SECTION_LABELS[rec.section].toLowerCase()}`}
      description="Your edit replaces the suggestion. It stays pending until you approve it."
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            loading={edit.isPending}
            disabled={tooLong || text.trim().length === 0}
            onClick={() =>
              edit.mutate(
                { id: rec.id, content: text.trim() },
                { onSuccess: () => onOpenChange(false) },
              )
            }
          >
            Save edit
          </Button>
        </>
      }
    >
      <Field
        label="Suggested content"
        error={
          tooLong
            ? `At most ${max} characters`
            : edit.isError
              ? errorMessage(edit.error)
              : undefined
        }
        hint={`${text.length}/${max}`}
      >
        {(p) => <Textarea {...p} rows={6} value={text} onChange={(e) => setText(e.target.value)} />}
      </Field>
    </Dialog>
  );
}

export function RecommendationCard({
  rec,
  onOpen,
}: {
  rec: Recommendation;
  onOpen: (id: string) => void;
}) {
  const decide = useDecision();
  const offline = useIsOffline();
  const [confirm, setConfirm] = useState<"approve" | "reject" | null>(null);
  const [editing, setEditing] = useState(false);
  const pending = rec.status === "pending";
  const textual = NAUKRI_SECTIONS.has(rec.section);
  const suggested = suggestedText(rec);

  return (
    <article className="rounded-lg border border-border bg-surface p-4">
      <header className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-semibold">{SECTION_LABELS[rec.section]}</h3>
          <StatusBadge domain="recommendation" value={rec.status} />
          {rec.confidence !== null && <Badge tone="info">Confidence {rec.confidence}%</Badge>}
        </div>
        <span className="text-xs text-muted-foreground">
          {formatRelative(rec.created_at)}
          {pending && rec.expires_at && ` · expires ${formatDate(rec.expires_at)}`}
        </span>
      </header>
      <ContentCompare before={rec.original_content} after={suggested} />
      {rec.reason && (
        <p className="mt-3 text-sm">
          <span className="text-muted-foreground">Why: </span>
          {rec.reason}
        </p>
      )}
      <details className="mt-2 text-sm">
        <summary className="cursor-pointer text-muted-foreground">
          Supporting evidence and job-market signals
        </summary>
        <div className="mt-2">
          <EvidenceList evidence={rec.supporting_evidence} />
        </div>
        {rec.prompt_version && (
          <p className="mt-2 text-xs text-muted-foreground">
            Rule set / prompt: {rec.prompt_version}
          </p>
        )}
      </details>
      <footer className="mt-4 flex flex-wrap gap-2">
        {pending && (
          <>
            <Button size="sm" disabled={offline} onClick={() => setConfirm("approve")}>
              Approve…
            </Button>
            {textual && (
              <Button
                size="sm"
                variant="secondary"
                disabled={offline}
                onClick={() => setEditing(true)}
              >
                Edit
              </Button>
            )}
            {textual && (
              <Button
                size="sm"
                variant="secondary"
                disabled={offline}
                loading={decide.isPending && decide.variables?.action === "alternative"}
                onClick={() => decide.mutate({ id: rec.id, action: "alternative" })}
              >
                Request alternative
              </Button>
            )}
            <Button
              size="sm"
              variant="ghost"
              disabled={offline}
              onClick={() => setConfirm("reject")}
            >
              Reject…
            </Button>
          </>
        )}
        <Button size="sm" variant="link" onClick={() => onOpen(rec.id)}>
          Details and history
        </Button>
      </footer>
      {decide.isError && errorDetail(decide.error, "run_id") && (
        <p role="alert" className="mt-2 text-xs text-danger">
          AI run {errorDetail(decide.error, "run_id")} failed; the suggestion is unchanged.
        </p>
      )}
      <ConfirmDialog
        open={confirm === "approve"}
        onOpenChange={(o) => !o && setConfirm(null)}
        title={`Approve ${SECTION_LABELS[rec.section].toLowerCase()}?`}
        description={approveEffect(rec)}
        confirmLabel="Approve"
        onConfirm={() => decide.mutateAsync({ id: rec.id, action: "approve" })}
      >
        <ContentCompare before={rec.original_content} after={suggested} />
      </ConfirmDialog>
      <ConfirmDialog
        open={confirm === "reject"}
        onOpenChange={(o) => !o && setConfirm(null)}
        title="Reject this suggestion?"
        description="It will not be applied or queued. This cannot be undone."
        confirmLabel="Reject"
        tone="danger"
        onConfirm={() => decide.mutateAsync({ id: rec.id, action: "reject" })}
      />
      {editing && <EditDialog rec={rec} open={editing} onOpenChange={setEditing} />}
    </article>
  );
}
