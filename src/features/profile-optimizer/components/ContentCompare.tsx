/** Before/after text, side by side on wide screens, stacked on phones. Text only, no HTML. */
import { PlainText } from "@/components/common/layout-parts";

export function ContentCompare({ before, after }: { before: string | null; after: string | null }) {
  return (
    <div className="grid gap-3 md:grid-cols-2">
      <div className="rounded-md border border-border bg-surface-muted p-3">
        <p className="mb-1 text-xs font-medium text-muted-foreground">Current</p>
        <PlainText text={before} className="text-sm" />
      </div>
      <div className="rounded-md border border-accent/40 bg-accent-muted p-3">
        <p className="mb-1 text-xs font-medium text-accent">Suggested</p>
        <PlainText text={after} className="text-sm" />
      </div>
    </div>
  );
}

/** Supporting evidence is free-form JSON from the backend; render its values as text. */
export function EvidenceList({ evidence }: { evidence: unknown }) {
  if (evidence === null || evidence === undefined)
    return <p className="text-sm text-muted-foreground">No evidence recorded.</p>;
  const entries: [string, unknown][] = Array.isArray(evidence)
    ? evidence.map((v, i) => [String(i + 1), v])
    : typeof evidence === "object"
      ? Object.entries(evidence as Record<string, unknown>)
      : [["", evidence]];
  if (entries.length === 0)
    return <p className="text-sm text-muted-foreground">No evidence recorded.</p>;
  return (
    <ul className="flex flex-col gap-1 text-sm">
      {entries.map(([key, value]) => (
        <li key={key} className="break-words">
          {key && <span className="text-muted-foreground">{key.replace(/_/g, " ")}: </span>}
          {typeof value === "object" ? JSON.stringify(value) : String(value)}
        </li>
      ))}
    </ul>
  );
}
