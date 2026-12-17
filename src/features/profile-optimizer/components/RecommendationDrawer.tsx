import { Dialog } from "@/components/ui/dialog";
import { QueryState } from "@/components/feedback/states";
import { StatusBadge } from "@/components/common/StatusBadge";
import { SECTION_LABELS } from "@/features/profile-optimizer/api";
import { ContentCompare } from "@/features/profile-optimizer/components/ContentCompare";
import { UpdateProgress } from "@/features/profile-optimizer/components/UpdateQueue";
import { useRecommendation } from "@/features/profile-optimizer/hooks";
import { formatDateTime, humanize } from "@/lib/formatters";

export function RecommendationDrawer({ id, onClose }: { id: string | null; onClose: () => void }) {
  const query = useRecommendation(id);
  return (
    <Dialog
      open={id !== null}
      onOpenChange={(o) => !o && onClose()}
      title="Suggestion details"
      side="right"
    >
      <QueryState query={query}>
        {(rec) => (
          <div className="flex flex-col gap-5">
            <div className="flex items-center gap-2">
              <span className="font-semibold">{SECTION_LABELS[rec.section]}</span>
              <StatusBadge domain="recommendation" value={rec.status} />
            </div>
            <ContentCompare before={rec.original_content} after={rec.suggested_content} />
            <section>
              <h3 className="mb-2 text-sm font-semibold">Naukri update</h3>
              {rec.update ? (
                <div className="flex flex-col gap-2">
                  <StatusBadge domain="update" value={rec.update.status} />
                  <UpdateProgress status={rec.update.status} />
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">Not queued.</p>
              )}
            </section>
            <section>
              <h3 className="mb-2 text-sm font-semibold">Decision history</h3>
              {rec.decisions.length === 0 ? (
                <p className="text-sm text-muted-foreground">No decisions yet.</p>
              ) : (
                <ol className="flex flex-col gap-2 text-sm">
                  {rec.decisions.map((d) => (
                    <li
                      key={d.decided_at + d.decision}
                      className="rounded-md border border-border p-2"
                    >
                      <span className="font-medium">{humanize(d.decision)}</span>{" "}
                      <span className="text-muted-foreground">
                        via {d.decided_by} · {formatDateTime(d.decided_at)}
                      </span>
                      {d.edited_content && (
                        <p className="mt-1 whitespace-pre-wrap">{d.edited_content}</p>
                      )}
                    </li>
                  ))}
                </ol>
              )}
            </section>
          </div>
        )}
      </QueryState>
    </Dialog>
  );
}
