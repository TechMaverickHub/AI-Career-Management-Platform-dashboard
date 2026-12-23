/** AI-proposed interview questions: pending until the user picks and saves them. */
import { Sparkles } from "lucide-react";
import { useState } from "react";
import { Panel } from "@/components/common/layout-parts";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/form";
import type { Project, ProposedQuestion } from "@/features/projects/api";
import { useGenerateQuestions } from "@/features/projects/hooks";
import { useSaveQuestions } from "@/features/questions/hooks";
import { errorMessage } from "@/lib/errors";
import { humanize } from "@/lib/formatters";
import { useIsOffline } from "@/store/network-store";

export function GenerateQuestions({ project }: { project: Project }) {
  const generate = useGenerateQuestions(project.id);
  const save = useSaveQuestions(project.id);
  const offline = useIsOffline();
  const [proposals, setProposals] = useState<ProposedQuestion[] | null>(null);
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const noDetails = !project.description && project.tech_stack.length === 0;

  const run = () => {
    save.reset();
    generate.mutate(undefined, {
      onSuccess: (data) => {
        setProposals(data.questions);
        setSelected(new Set());
      },
    });
  };
  const toggle = (question: string, on: boolean) => {
    const next = new Set(selected);
    if (on) next.add(question);
    else next.delete(question);
    setSelected(next);
  };
  // Saved and already-existing proposals leave the list; failed ones stay selected.
  const saveSelected = () =>
    save.mutate([...selected], {
      onSuccess: ({ added, existing }) => {
        const done = new Set([...added, ...existing]);
        setProposals((list) => list?.filter((p) => !done.has(p.question)) ?? null);
        setSelected((prev) => new Set([...prev].filter((q) => !done.has(q))));
      },
    });
  const kinds = [...new Set(proposals?.map((p) => p.kind))];

  return (
    <Panel
      title="Generate questions"
      actions={
        <Button
          size="sm"
          variant="secondary"
          loading={generate.isPending}
          disabled={offline || noDetails || save.isPending}
          onClick={run}
        >
          <Sparkles className="h-4 w-4" aria-hidden />
          {proposals ? "Generate again" : "Generate questions"}
        </Button>
      }
    >
      <p className="text-xs text-muted-foreground">
        {noDetails
          ? "Add a description or a tech stack to generate questions."
          : "The project's details go to the AI provider. Emails, links and phone numbers are masked, names are not."}
      </p>
      {generate.isError && (
        <p role="alert" className="mt-3 text-sm text-danger">
          {errorMessage(generate.error)}
        </p>
      )}
      {save.data && (
        <p role="status" className="mt-3 text-sm">
          Saved {save.data.added.length}.
          {save.data.existing.length > 0 && ` Already saved: ${save.data.existing.length}.`}
        </p>
      )}
      {save.data && save.data.failed.length > 0 && (
        <ul role="alert" className="mt-2 text-sm text-danger">
          {save.data.failed.map(({ item, message }) => (
            <li key={item}>
              {item} — {message}
            </li>
          ))}
        </ul>
      )}
      {proposals?.length === 0 && (
        <p role="status" className="mt-3 text-sm">
          No new questions to save.
        </p>
      )}
      {proposals && proposals.length > 0 && (
        <div className="mt-3 flex flex-col gap-4">
          <p className="text-sm font-medium">Proposed by AI — not saved yet</p>
          {kinds.map((kind) => (
            <fieldset key={kind} className="flex flex-col gap-2">
              <legend className="mb-1 text-sm font-semibold">{humanize(kind)}</legend>
              {proposals
                .filter((p) => p.kind === kind)
                .map((p) => (
                  <div key={p.question}>
                    <Checkbox
                      label={p.question}
                      checked={selected.has(p.question)}
                      onChange={(e) => toggle(p.question, e.target.checked)}
                    />
                    <p className="ml-6 text-xs text-muted-foreground">
                      {p.technology && <span className="font-medium">{p.technology} · </span>}
                      {p.hint}
                    </p>
                  </div>
                ))}
            </fieldset>
          ))}
          <div>
            <Button
              loading={save.isPending}
              disabled={offline || selected.size === 0}
              onClick={saveSelected}
            >
              Save selected ({selected.size})
            </Button>
          </div>
        </div>
      )}
    </Panel>
  );
}
