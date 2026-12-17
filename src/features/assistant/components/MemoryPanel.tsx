/** Career memory: durable facts the assistant may use. Material edits need approval. */
import { useState } from "react";
import { Link } from "react-router";
import { EmptyState, QueryState } from "@/components/feedback/states";
import { StatusBadge, statusLabel } from "@/components/common/StatusBadge";
import { Pagination } from "@/components/tables/DataTable";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Select, Textarea, toOptions } from "@/components/ui/form";
import type { Memory } from "@/features/assistant/api";
import { useMemory, useUpdateMemory } from "@/features/assistant/hooks";
import { MEMORY_KINDS, MEMORY_STATUSES, type MemoryKind } from "@/lib/constants";
import { errorMessage, isApiError } from "@/lib/errors";
import { formatRelative, humanize } from "@/lib/formatters";
import { useIsOffline } from "@/store/network-store";

function EditMemory({ memory, onClose }: { memory: Memory; onClose: () => void }) {
  const update = useUpdateMemory();
  const [kind, setKind] = useState<MemoryKind>(memory.kind);
  const [content, setContent] = useState(memory.content);
  const needsApproval = isApiError(update.error) && update.error.code === "APPROVAL_REQUIRED";
  return (
    <Dialog
      open
      onOpenChange={(o) => !o && onClose()}
      title="Edit memory"
      description="Changing the content or kind is a material change: it creates a draft for your approval instead of applying directly."
      footer={
        needsApproval ? (
          <Button onClick={onClose}>Close</Button>
        ) : (
          <>
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button
              loading={update.isPending}
              disabled={!content.trim() || content.length > 300}
              onClick={() =>
                update.mutate(
                  { id: memory.id, body: { kind, content: content.trim() } },
                  { onSuccess: onClose },
                )
              }
            >
              Propose change
            </Button>
          </>
        )
      }
    >
      {needsApproval ? (
        <p role="status" className="text-sm">
          A draft was created and nothing changed yet.{" "}
          <Link
            to="/profile-optimizer?section=career_memory&status=pending"
            className="text-accent underline"
          >
            Review it in approvals
          </Link>
          .
        </p>
      ) : (
        <div className="flex flex-col gap-4">
          <Field label="Kind">
            {(p) => (
              <Select
                {...p}
                options={toOptions(MEMORY_KINDS)}
                value={kind}
                onChange={(e) => setKind(e.target.value as MemoryKind)}
              />
            )}
          </Field>
          <Field
            label="Content"
            hint={`${content.length}/300`}
            error={update.isError ? errorMessage(update.error) : undefined}
          >
            {(p) => (
              <Textarea {...p} value={content} onChange={(e) => setContent(e.target.value)} />
            )}
          </Field>
        </div>
      )}
    </Dialog>
  );
}

export function MemoryPanel() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [kind, setKind] = useState("");
  const query = useMemory({ page, page_size: 20, status, kind });
  const update = useUpdateMemory();
  const offline = useIsOffline();
  const [editing, setEditing] = useState<Memory | null>(null);
  return (
    <div className="rounded-lg border border-border bg-surface p-4">
      <div className="mb-4 grid max-w-md gap-2 sm:grid-cols-2">
        <Select
          aria-label="Status"
          placeholder="All statuses"
          options={MEMORY_STATUSES.map((s) => ({ value: s, label: statusLabel("memory", s) }))}
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
        />
        <Select
          aria-label="Kind"
          placeholder="All kinds"
          options={toOptions(MEMORY_KINDS)}
          value={kind}
          onChange={(e) => {
            setKind(e.target.value);
            setPage(1);
          }}
        />
      </div>
      <QueryState
        query={query}
        isEmpty={(d) => d.items.length === 0}
        empty={
          <EmptyState
            title="No memories"
            description="When you tell the assistant lasting facts about yourself, it proposes memories for your approval."
          />
        }
      >
        {(d) => (
          <>
            <ul className="divide-y divide-border">
              {d.items.map((m) => (
                <li
                  key={m.id}
                  className="flex flex-col gap-2 py-3 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div className="text-sm">
                    <div className="mb-1 flex items-center gap-2">
                      <Badge tone="accent">{humanize(m.kind)}</Badge>
                      <StatusBadge domain="memory" value={m.status} />
                      <span className="text-xs text-muted-foreground">
                        v{m.version} · {formatRelative(m.updated_at)}
                      </span>
                    </div>
                    <p className="whitespace-pre-wrap">{m.content}</p>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    {m.status === "pending" && (
                      <Button size="sm" variant="secondary" asChild>
                        <Link to="/profile-optimizer?section=career_memory&status=pending">
                          Review
                        </Link>
                      </Button>
                    )}
                    {(m.status === "active" || m.status === "archived") && (
                      <>
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={offline}
                          onClick={() => setEditing(m)}
                        >
                          Edit
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={offline}
                          onClick={() =>
                            update.mutate({
                              id: m.id,
                              body: { status: m.status === "active" ? "archived" : "active" },
                            })
                          }
                        >
                          {m.status === "active" ? "Archive" : "Restore"}
                        </Button>
                      </>
                    )}
                  </div>
                </li>
              ))}
            </ul>
            <Pagination meta={d.meta} onPage={setPage} />
          </>
        )}
      </QueryState>
      {editing && <EditMemory memory={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}
