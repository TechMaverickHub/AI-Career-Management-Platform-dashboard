/** A page of questions with edit and delete; shared by the question bank and a project. */
import { Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { EmptyState, QueryState } from "@/components/feedback/states";
import { DataTable, Pagination, type Column } from "@/components/tables/DataTable";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import type { Question, QuestionListParams } from "@/features/questions/api";
import { QuestionFormDialog } from "@/features/questions/components/QuestionFormDialog";
import { useDeleteQuestion, useQuestions } from "@/features/questions/hooks";
import { formatDate } from "@/lib/formatters";
import { useIsOffline } from "@/store/network-store";

interface Props {
  params: QuestionListParams;
  onPage: (page: number) => void;
  emptyTitle: string;
}

export function QuestionList({ params, onPage, emptyTitle }: Props) {
  const query = useQuestions(params);
  const remove = useDeleteQuestion();
  const offline = useIsOffline();
  const [editing, setEditing] = useState<Question | null>(null);
  const [deleting, setDeleting] = useState<Question | null>(null);

  const columns: Column<Question>[] = [
    {
      key: "question",
      header: "Question",
      cell: (q) => (
        <>
          <span className="break-words">{q.question}</span>
          {!q.answer && <span className="block text-xs text-muted-foreground">No answer yet</span>}
        </>
      ),
    },
    { key: "skill", header: "Skill", cell: (q) => q.skill?.name ?? "—" },
    { key: "due", header: "Due", cell: (q) => formatDate(q.due_on) },
    { key: "forgot", header: "Forgotten", cell: (q) => q.forgot_count },
    {
      key: "actions",
      header: "Actions",
      cell: (q) => (
        <span className="inline-flex gap-1">
          <Button
            variant="ghost"
            size="icon"
            disabled={offline}
            aria-label={`Edit ${q.question}`}
            onClick={() => setEditing(q)}
          >
            <Pencil className="h-4 w-4" aria-hidden />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            disabled={offline}
            aria-label={`Delete ${q.question}`}
            onClick={() => setDeleting(q)}
          >
            <Trash2 className="h-4 w-4" aria-hidden />
          </Button>
        </span>
      ),
    },
  ];

  return (
    <>
      <QueryState
        query={query}
        isEmpty={(d) => d.meta.total === 0}
        empty={<EmptyState title={emptyTitle} />}
      >
        {(d) => (
          <>
            <DataTable columns={columns} rows={d.items} rowKey={(q) => q.id} caption="Questions" />
            <Pagination meta={d.meta} onPage={onPage} />
          </>
        )}
      </QueryState>
      {editing && <QuestionFormDialog question={editing} onClose={() => setEditing(null)} />}
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Delete this question?"
        description="The question, its answer and its revision history are deleted permanently."
        confirmLabel="Delete question"
        tone="danger"
        onConfirm={() => remove.mutateAsync(deleting?.id ?? "")}
      />
    </>
  );
}
