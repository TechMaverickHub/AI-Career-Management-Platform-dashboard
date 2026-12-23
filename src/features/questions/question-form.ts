import { z } from "zod";
import type { Question, QuestionPatch } from "@/features/questions/api";
import { emptyToNull } from "@/lib/form-errors";

export const QuestionFormSchema = z.object({
  question: z.string().trim().min(1, "Required").max(1000),
  answer: z.string().max(10_000),
  skill_id: z.string(),
  interview_id: z.string(),
  project_id: z.string(),
});
export type QuestionForm = z.infer<typeof QuestionFormSchema>;

export const QUESTION_FIELDS = ["question", "answer", "skill_id", "interview_id", "project_id"];

export type QuestionDefaults = Partial<Pick<QuestionForm, "interview_id" | "project_id">>;

export function toQuestionForm(q: Question | null, defaults: QuestionDefaults = {}): QuestionForm {
  return {
    question: q?.question ?? "",
    answer: q?.answer ?? "",
    skill_id: q?.skill?.id ?? "",
    interview_id: q?.interview_id ?? defaults.interview_id ?? "",
    project_id: q?.project_id ?? defaults.project_id ?? "",
  };
}

export function toQuestionBody(v: QuestionForm) {
  return {
    question: v.question.trim(),
    answer: emptyToNull(v.answer),
    skill_id: emptyToNull(v.skill_id),
    interview_id: emptyToNull(v.interview_id),
    project_id: emptyToNull(v.project_id),
  };
}

/** Only what changed, so an untouched field is never sent. */
export function questionPatch(edited: QuestionForm, original: QuestionForm): QuestionPatch {
  const before: Record<string, unknown> = toQuestionBody(original);
  return Object.fromEntries(
    Object.entries(toQuestionBody(edited)).filter(([k, v]) => v !== before[k]),
  );
}
