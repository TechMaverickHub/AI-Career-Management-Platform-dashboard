/** Agent execution: workflow, agent, status and steps. Audit rows are references, never text. */
import { QueryState } from "@/components/feedback/states";
import { DefinitionList } from "@/components/common/layout-parts";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Dialog } from "@/components/ui/dialog";
import { useRun } from "@/features/assistant/hooks";
import { formatDateTime, humanize } from "@/lib/formatters";

export function RunDetails({ runId, onClose }: { runId: string | null; onClose: () => void }) {
  const query = useRun(runId);
  return (
    <Dialog
      open={runId !== null}
      onOpenChange={(o) => !o && onClose()}
      title="Agent run"
      side="right"
    >
      <QueryState query={query}>
        {(run) => (
          <div className="flex flex-col gap-5">
            <DefinitionList
              items={[
                ["Status", <StatusBadge key="s" domain="run" value={run.status} />],
                ["Workflow", humanize(run.workflow_name)],
                ["Agent", humanize(run.agent_name)],
                ["Intent", humanize(run.intent)],
                ["Provider / model", [run.provider, run.model].filter(Boolean).join(" · ") || "—"],
                ["Prompt version", run.prompt_version ?? "—"],
                ["Started", formatDateTime(run.started_at)],
                ["Completed", formatDateTime(run.completed_at)],
                ["Error", run.error_summary ? humanize(run.error_summary) : "—"],
              ]}
            />
            <section>
              <h3 className="mb-2 text-sm font-semibold">Steps</h3>
              <ol className="flex flex-col gap-1.5 text-sm">
                {run.audit_logs.map((log) => (
                  <li
                    key={log.event_type + log.timestamp}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border px-2 py-1.5"
                  >
                    <span className={log.event_type.includes("failed") ? "text-danger" : ""}>
                      {humanize(log.event_type)}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {log.sources &&
                        log.sources.length > 0 &&
                        `sources: ${log.sources.join(", ")} · `}
                      {formatDateTime(log.timestamp)}
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          </div>
        )}
      </QueryState>
    </Dialog>
  );
}
