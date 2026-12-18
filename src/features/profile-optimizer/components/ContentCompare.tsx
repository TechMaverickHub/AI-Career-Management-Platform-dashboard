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

function asText(value: unknown): string {
  if (value === null || value === undefined) return "—";
  if (Array.isArray(value)) return value.map(asText).join(", ");
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

/**
 * Supporting evidence: a list of free-form objects (contract: `Record<string, unknown>[]`).
 * Each item is shown as its fields, as plain text.
 */
export function EvidenceList({ evidence }: { evidence: Record<string, unknown>[] }) {
  if (evidence.length === 0)
    return <p className="text-sm text-muted-foreground">No evidence recorded.</p>;
  return (
    <ul className="flex flex-col gap-2 text-sm">
      {evidence.map((item, i) => (
        <li key={i} className="break-words rounded-md bg-surface-muted px-2 py-1.5">
          {Object.entries(item).map(([key, value]) => (
            <div key={key}>
              <span className="text-muted-foreground">{key.replace(/_/g, " ")}: </span>
              {asText(value)}
            </div>
          ))}
        </li>
      ))}
    </ul>
  );
}
