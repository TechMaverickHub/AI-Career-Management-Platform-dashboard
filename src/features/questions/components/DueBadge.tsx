import { useDueQuestions } from "@/features/questions/hooks";

export function DueBadge() {
  const total = useDueQuestions().data?.meta.total;
  if (!total) return null;
  return (
    <span className="ml-auto rounded-full bg-accent-muted px-1.5 text-xs font-medium text-accent">
      {total}
      <span className="sr-only"> due</span>
    </span>
  );
}
