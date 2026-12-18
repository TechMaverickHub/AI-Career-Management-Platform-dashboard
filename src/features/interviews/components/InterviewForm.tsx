/** Create or edit an interview. Feedback and lists stay local (never sent to the AI). */
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { TagInput } from "@/components/forms/TagInput";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea, toOptions } from "@/components/ui/form";
import type { Interview, InterviewInput } from "@/features/interviews/api";
import { INTERVIEW_TYPES, type InterviewType } from "@/lib/constants";
import { applyServerErrors, emptyToNull } from "@/lib/form-errors";
import { fromLocalInput, toLocalInput } from "@/lib/formatters";

const list = z.array(z.string().max(200)).max(20);
const Schema = z.object({
  round: z.string().refine((v) => /^\d+$/.test(v) && Number(v) >= 1 && Number(v) <= 20, "1–20"),
  interview_type: z.enum(INTERVIEW_TYPES),
  scheduled_at: z.string(),
  feedback: z.string().max(5000),
  strengths: list,
  weaknesses: list,
  next_actions: list,
});
type Form = z.infer<typeof Schema>;

function toForm(i?: Interview | null): Form {
  return {
    round: String(i?.round ?? 1),
    interview_type: i?.interview_type ?? "technical",
    scheduled_at: toLocalInput(i?.scheduled_at),
    feedback: i?.feedback ?? "",
    strengths: i?.strengths ?? [],
    weaknesses: i?.weaknesses ?? [],
    next_actions: i?.next_actions ?? [],
  };
}

interface InterviewFormProps {
  interview?: Interview | null;
  submitLabel: string;
  pending: boolean;
  onSubmit: (body: InterviewInput, onError: (error: unknown) => void) => void;
  onCancel?: () => void;
}

export function InterviewForm({
  interview,
  submitLabel,
  pending,
  onSubmit,
  onCancel,
}: InterviewFormProps) {
  const form = useForm<Form>({ resolver: zodResolver(Schema), defaultValues: toForm(interview) });
  const e = form.formState.errors;
  const submit = form.handleSubmit((v) =>
    onSubmit(
      {
        round: Number(v.round),
        interview_type: v.interview_type as InterviewType,
        scheduled_at: fromLocalInput(v.scheduled_at),
        feedback: emptyToNull(v.feedback),
        strengths: v.strengths,
        weaknesses: v.weaknesses,
        next_actions: v.next_actions,
      },
      (error) => applyServerErrors(error, form.setError, Object.keys(Schema.shape)),
    ),
  );
  const tags = (name: "strengths" | "weaknesses" | "next_actions", label: string) => (
    <Field label={label} error={e[name]?.message} hint="Press Enter to add">
      {(p) => (
        <Controller
          control={form.control}
          name={name}
          render={({ field }) => (
            <TagInput {...p} value={field.value} onChange={field.onChange} maxLength={200} />
          )}
        />
      )}
    </Field>
  );
  return (
    <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
      <Field label="Round" error={e.round?.message}>
        {(p) => <Input {...p} inputMode="numeric" {...form.register("round")} />}
      </Field>
      <Field label="Type" error={e.interview_type?.message}>
        {(p) => (
          <Select
            {...p}
            options={toOptions(INTERVIEW_TYPES)}
            {...form.register("interview_type")}
          />
        )}
      </Field>
      <Field label="Scheduled at" error={e.scheduled_at?.message} hint="Your local time">
        {(p) => <Input {...p} type="datetime-local" {...form.register("scheduled_at")} />}
      </Field>
      <div />
      <Field label="Feedback" error={e.feedback?.message} className="sm:col-span-2">
        {(p) => <Textarea {...p} rows={4} {...form.register("feedback")} />}
      </Field>
      {tags("strengths", "Strengths")}
      {tags("weaknesses", "Weaknesses")}
      <div className="sm:col-span-2">{tags("next_actions", "Next actions")}</div>
      <div className="flex justify-end gap-2 sm:col-span-2">
        {onCancel && (
          <Button variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button type="submit" loading={pending}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
