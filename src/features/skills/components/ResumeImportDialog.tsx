import { useState } from "react";
import { EmptyState } from "@/components/feedback/states";
import { ResumeFileStep } from "@/components/forms/ResumeFileStep";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import type { ResumeExtraction } from "@/features/skills/api";
import { ExtractedSkillsReview } from "@/features/skills/components/ExtractedSkillsReview";
import {
  useAddExtractedSkills,
  useExtractResumeSkills,
  type AddOutcome,
} from "@/features/skills/hooks";

interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** The body unmounts when the dialog closes, which resets every step. */
export function ResumeImportDialog({ open, onOpenChange }: DialogProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Import skills from resume"
      description="Your resume is read in the browser; its text is sent to the backend to find skills."
    >
      <ImportBody onClose={() => onOpenChange(false)} />
    </Dialog>
  );
}

function ImportBody({ onClose }: { onClose: () => void }) {
  const extract = useExtractResumeSkills();
  const add = useAddExtractedSkills();
  const [extraction, setExtraction] = useState<ResumeExtraction | null>(null);
  const [outcome, setOutcome] = useState<AddOutcome | null>(null);

  if (outcome) return <Outcome outcome={outcome} onClose={onClose} />;

  if (extraction) {
    if (extraction.skills.length === 0) {
      return (
        <EmptyState
          title="No skills found in this resume"
          description="Try another file, or add skills manually."
        />
      );
    }
    return (
      <ExtractedSkillsReview
        skills={extraction.skills}
        truncated={extraction.truncated}
        saving={add.isPending}
        onCancel={onClose}
        onConfirm={(selected) => add.mutate(selected, { onSuccess: setOutcome })}
      />
    );
  }

  return (
    <ResumeFileStep
      extractingLabel="Extracting skills…"
      extracting={extract.isPending}
      onExtract={(body, onError) => extract.mutate(body, { onSuccess: setExtraction, onError })}
    />
  );
}

function Outcome({ outcome, onClose }: { outcome: AddOutcome; onClose: () => void }) {
  return (
    <div className="flex flex-col gap-3 text-sm" role="status">
      <p>
        Added {outcome.added} skill{outcome.added === 1 ? "" : "s"} as unverified.
      </p>
      {outcome.existing.length > 0 && <p>Already in your list: {outcome.existing.join(", ")}.</p>}
      {outcome.failed.length > 0 && (
        <div role="alert" className="text-danger">
          Could not add:
          <ul className="list-disc pl-5">
            {outcome.failed.map((f) => (
              <li key={f.name}>
                {f.name} — {f.message}
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="flex justify-end">
        <Button onClick={onClose}>Done</Button>
      </div>
    </div>
  );
}
