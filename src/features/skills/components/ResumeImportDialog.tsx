import { useState } from "react";
import { EmptyState } from "@/components/feedback/states";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/form";
import type { ResumeExtraction } from "@/features/skills/api";
import { ExtractedSkillsReview } from "@/features/skills/components/ExtractedSkillsReview";
import {
  useAddExtractedSkills,
  useExtractResumeSkills,
  type AddOutcome,
} from "@/features/skills/hooks";
import { resumeToMarkdown, ResumeFileError } from "@/features/skills/resume/resume-to-markdown";
import { errorMessage } from "@/lib/errors";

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
  const [lastFile, setLastFile] = useState<File | null>(null);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [extraction, setExtraction] = useState<ResumeExtraction | null>(null);
  const [outcome, setOutcome] = useState<AddOutcome | null>(null);

  const run = async (file: File) => {
    setLastFile(file);
    setError(null);
    setReading(true);
    let markdown: string;
    try {
      markdown = await resumeToMarkdown(file);
    } catch (e) {
      setError(e instanceof ResumeFileError ? e.message : "This file could not be read.");
      return;
    } finally {
      setReading(false);
    }
    extract.mutate(
      { filename: file.name, markdown },
      { onSuccess: setExtraction, onError: (e) => setError(errorMessage(e)) },
    );
  };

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

  const busy = reading || extract.isPending;
  return (
    <div className="flex flex-col gap-3">
      <Field label="Resume file (PDF or DOCX, up to 5 MB)">
        {(p) => (
          <Input
            {...p}
            type="file"
            accept=".pdf,.docx"
            disabled={busy}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void run(file);
            }}
          />
        )}
      </Field>
      <div aria-live="polite" className="text-sm text-muted-foreground">
        {reading && "Reading resume…"}
        {extract.isPending && "Extracting skills…"}
      </div>
      {error && (
        <div role="alert" className="rounded-md bg-danger-muted px-3 py-2 text-sm text-danger">
          {error}
          {extract.isError && lastFile && (
            <Button
              size="sm"
              variant="secondary"
              className="ml-2"
              onClick={() => void run(lastFile)}
            >
              Retry
            </Button>
          )}
        </div>
      )}
    </div>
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
