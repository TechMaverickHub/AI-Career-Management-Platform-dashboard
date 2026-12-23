/** One due card at a time. Review buttons exist only here: cards cannot be reviewed early. */
import { useState } from "react";
import { EmptyState, QueryState } from "@/components/feedback/states";
import { PlainText } from "@/components/common/layout-parts";
import { Button } from "@/components/ui/button";
import type { Question } from "@/features/questions/api";
import { QuestionFormDialog } from "@/features/questions/components/QuestionFormDialog";
import { useDueQuestions, useReviewQuestion } from "@/features/questions/hooks";
import { useIsOffline } from "@/store/network-store";

function Card({ question }: { question: Question }) {
  const review = useReviewQuestion();
  const offline = useIsOffline();
  const [shown, setShown] = useState(false);
  const [editing, setEditing] = useState(false);
  const disabled = offline || review.isPending;
  const answer = (result: "knew" | "forgot") => review.mutate({ id: question.id, result });
  return (
    <div className="flex flex-col gap-4">
      <PlainText text={question.question} className="text-base font-medium" />
      {shown ? (
        <div aria-live="polite">
          {question.answer ? (
            <PlainText text={question.answer} className="text-sm leading-relaxed" />
          ) : (
            <Button variant="link" disabled={offline} onClick={() => setEditing(true)}>
              Add answer
            </Button>
          )}
        </div>
      ) : (
        <div>
          <Button variant="secondary" onClick={() => setShown(true)}>
            Show answer
          </Button>
        </div>
      )}
      <div className="flex gap-2">
        <Button disabled={disabled} onClick={() => answer("knew")}>
          I knew it
        </Button>
        <Button variant="secondary" disabled={disabled} onClick={() => answer("forgot")}>
          I forgot
        </Button>
      </div>
      {editing && <QuestionFormDialog question={question} onClose={() => setEditing(false)} />}
    </div>
  );
}

export function Revision() {
  const query = useDueQuestions();
  return (
    <QueryState
      query={query}
      isEmpty={(d) => d.items.length === 0}
      empty={<EmptyState title="Done for today" description="No questions are due." />}
    >
      {(d) => {
        const [next] = d.items;
        return next ? (
          <>
            <p className="mb-3 text-xs text-muted-foreground">{d.meta.total} due</p>
            <Card key={next.id} question={next} />
          </>
        ) : null;
      }}
    </QueryState>
  );
}
