/** Page structure pieces: header, panels, stat tiles, tabs, progress, score, external link. */
import { ExternalLink as ExternalIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { cn, safeExternalUrl } from "@/lib/utils";

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({
  title,
  actions,
  children,
  className,
}: {
  title?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("rounded-lg border border-border bg-surface shadow-card", className)}>
      {(title || actions) && (
        <div className="flex items-center justify-between gap-2 px-5 pt-4">
          {title && <h2 className="text-sm font-semibold">{title}</h2>}
          {actions}
        </div>
      )}
      <div className="p-5">{children}</div>
    </section>
  );
}

export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="text-2xl font-semibold tracking-tight tabular-nums">{value}</span>
      {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
    </div>
  );
}

export function DefinitionList({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
      {items.map(([label, value]) => (
        <div key={label}>
          <dt className="text-xs text-muted-foreground">{label}</dt>
          <dd className="mt-0.5 text-sm break-words">{value ?? "—"}</dd>
        </div>
      ))}
    </dl>
  );
}

export interface TabItem<T extends string> {
  value: T;
  label: string;
}

export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
  label,
}: {
  tabs: TabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  label: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className="mb-4 flex gap-1 overflow-x-auto border-b border-border"
    >
      {tabs.map((tab) => (
        <button
          key={tab.value}
          type="button"
          role="tab"
          aria-selected={tab.value === value}
          onClick={() => onChange(tab.value)}
          className={cn(
            "-mb-px cursor-pointer border-b-2 px-3 py-2 text-sm whitespace-nowrap",
            tab.value === value
              ? "border-accent font-medium text-foreground"
              : "border-transparent text-muted-foreground hover:text-foreground",
          )}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}

export function ProgressBar({ value, label }: { value: number; label: string }) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      className="h-2 w-full overflow-hidden rounded-full bg-surface-muted"
    >
      <div className="h-full rounded-full bg-accent" style={{ width: `${clamped}%` }} />
    </div>
  );
}

const BAND_TONE = { strong: "success", suitable: "info", secondary: "neutral" } as const;
const BAND_LABEL = {
  strong: "Strong match",
  suitable: "Suitable",
  secondary: "Secondary",
} as const;
export type MatchBand = keyof typeof BAND_TONE;

/** Shows the backend's score as returned; never computes one. */
export function ScoreIndicator({
  score,
  band,
  stretch,
}: {
  score: number | null | undefined;
  band?: MatchBand | null | undefined;
  stretch?: boolean | undefined;
}) {
  if (score === null || score === undefined) {
    return <span className="text-xs text-muted-foreground">Not scored</span>;
  }
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="font-semibold tabular-nums" aria-label={`Match score ${score} of 100`}>
        {score}
      </span>
      {band && <Badge tone={BAND_TONE[band]}>{BAND_LABEL[band]}</Badge>}
      {stretch && <Badge tone="warning">Stretch</Badge>}
    </span>
  );
}

export function ExternalLink({ href, children }: { href: string | null; children: ReactNode }) {
  const safe = safeExternalUrl(href);
  if (!safe) return <span>{children}</span>;
  const host = new URL(safe).host;
  return (
    <a
      href={safe}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1 text-accent hover:underline"
      title={`Opens ${host} in a new tab`}
    >
      {children}
      <ExternalIcon className="h-3 w-3" aria-hidden />
      <span className="sr-only">(opens {host} in a new tab)</span>
    </a>
  );
}

/** Preserves line breaks in user or AI text without rendering any HTML. */
export function PlainText({
  text,
  className,
}: {
  text: string | null | undefined;
  className?: string;
}) {
  if (!text) return <span className="text-muted-foreground">—</span>;
  return <p className={cn("whitespace-pre-wrap break-words", className)}>{text}</p>;
}
