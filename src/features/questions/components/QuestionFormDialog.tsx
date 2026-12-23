import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Textarea } from "@/components/ui/form";
import type { Question } from "@/features/questions/api";
import { LinkSelect, type LinkField } from "@/features/questions/components/QuestionLinkSelects";
import { useCreateQuestion, useUpdateQuestion } from "@/features/questions/hooks";
import {
  QUESTION_FIELDS,
  QuestionFormSchema,
  questionPatch,
  toQuestionBody,
  toQuestionForm,
  type QuestionDefaults,
} from "@/features/questions/question-form";
import { applyServerErrors } from "@/lib/form-errors";

interface Props {
  question: Question | null;
  defaults?: QuestionDefaults;
  onClose: () => void;
}

const LINKS: [LinkField, string][] = [
  ["skill_id", "Skill"],
  ["interview_id", "Interview"],
  ["project_id", "Project"],
];

/** Mount only while open so the form always starts from the current question. */
export function QuestionFormDialog({ question, defaults, onClose }: Props) {
  const create = useCreateQuestion();
  const update = useUpdateQuestion();
  const original = toQuestionForm(question, defaults);
  const form = useForm({ resolver: zodResolver(QuestionFormSchema), defaultValues: original });
  const errors = form.formState.errors;

  const onSubmit = form.handleSubmit((v) => {
    const options = {
      onSuccess: onClose,
      onError: (e: unknown) => applyServerErrors(e, form.setError, QUESTION_FIELDS),
    };
    if (!question) return create.mutate(toQuestionBody(v), options);
    const body = questionPatch(v, original);
    if (Object.keys(body).length === 0) return onClose();
    update.mutate({ id: question.id, body }, options);
  });

  return (
    <Dialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={question ? "Edit question" : "Add question"}
      className="max-w-2xl"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="question-form" loading={create.isPending || update.isPending}>
            {question ? "Save" : "Add question"}
          </Button>
        </>
      }
    >
      <form id="question-form" onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <Field label="Question" error={errors.question?.message}>
          {(p) => <Input {...p} {...form.register("question")} />}
        </Field>
        <Field label="Answer" error={errors.answer?.message} hint="Optional; add it any time.">
          {(p) => <Textarea {...p} rows={6} {...form.register("answer")} />}
        </Field>
        {LINKS.map(([name, label]) => (
          <Field key={name} label={label} error={errors[name]?.message}>
            {(p) => (
              <Controller
                control={form.control}
                name={name}
                render={({ field }) => (
                  <LinkSelect {...p} {...field} field={name} placeholder="None" />
                )}
              />
            )}
          </Field>
        ))}
      </form>
    </Dialog>
  );
}
