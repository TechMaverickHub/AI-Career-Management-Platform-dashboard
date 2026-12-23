import { useState } from "react";
import { EmptyState } from "@/components/feedback/states";
import { ResumeFileStep } from "@/components/forms/ResumeFileStep";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import type { ProjectInput, ResumeProjects } from "@/features/projects/api";
import { ProposedProject } from "@/features/projects/components/ProposedProject";
import { useExtractResumeProjects, useImportProjects } from "@/features/projects/hooks";
import type { SaveOutcome } from "@/lib/save-each";

/** Mount only while open, which resets every step. */
export function ImportProjectsDialog({ onClose }: { onClose: () => void }) {
  const extract = useExtractResumeProjects();
  const [result, setResult] = useState<ResumeProjects | null>(null);
  return (
    <Dialog
      open
      onOpenChange={(o) => !o && onClose()}
      title="Import projects from resume"
      description="Your resume is read in the browser; its text goes to the AI provider to find projects. Emails, links and phone numbers are masked, names are not."
      className="max-w-2xl"
    >
      {result ? (
        <Review result={result} onClose={onClose} />
      ) : (
        <ResumeFileStep
          extractingLabel="Finding projects…"
          extracting={extract.isPending}
          onExtract={(body, onError) => extract.mutate(body, { onSuccess: setResult, onError })}
        />
      )}
    </Dialog>
  );
}

function Review({ result, onClose }: { result: ResumeProjects; onClose: () => void }) {
  const save = useImportProjects();
  const [projects, setProjects] = useState(result.projects);
  const [selected, setSelected] = useState(() => new Set(result.projects.map((_, i) => i)));
  const chosen = projects.filter((_, i) => selected.has(i));

  if (save.data) return <Summary outcome={save.data} onClose={onClose} />;
  if (projects.length === 0) return <EmptyState title="No projects found in this resume" />;

  const toggle = (index: number, on: boolean) => {
    const next = new Set(selected);
    if (on) next.add(index);
    else next.delete(index);
    setSelected(next);
  };
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm font-medium">Proposed — not saved yet</p>
      {result.truncated && (
        <p role="status" className="rounded-md bg-warning-muted px-3 py-2 text-sm text-warning">
          Only part of the resume was read, so some projects may be missing.
        </p>
      )}
      <ul className="flex flex-col gap-3">
        {projects.map((p, i) => (
          <li key={i}>
            <ProposedProject
              project={p}
              selected={selected.has(i)}
              onSelect={(on) => toggle(i, on)}
              onChange={(next) => setProjects(projects.map((old, j) => (j === i ? next : old)))}
            />
          </li>
        ))}
      </ul>
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onClose} disabled={save.isPending}>
          Cancel
        </Button>
        <Button
          loading={save.isPending}
          disabled={chosen.length === 0}
          onClick={() => save.mutate(chosen)}
        >
          Save {chosen.length} project{chosen.length === 1 ? "" : "s"}
        </Button>
      </div>
    </div>
  );
}

function Summary({
  outcome,
  onClose,
}: {
  outcome: SaveOutcome<ProjectInput>;
  onClose: () => void;
}) {
  return (
    <div className="flex flex-col gap-3 text-sm" role="status">
      <p>
        Added {outcome.added.length} project{outcome.added.length === 1 ? "" : "s"}.
      </p>
      {outcome.existing.length > 0 && (
        <p>Already added: {outcome.existing.map((p) => p.name).join(", ")}.</p>
      )}
      {outcome.failed.length > 0 && (
        <div role="alert" className="text-danger">
          Could not add:
          <ul className="list-disc pl-5">
            {outcome.failed.map(({ item, message }) => (
              <li key={item.name}>
                {item.name} — {message}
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
