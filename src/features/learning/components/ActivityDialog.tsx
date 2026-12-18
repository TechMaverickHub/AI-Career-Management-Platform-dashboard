import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { statusLabel } from "@/components/common/StatusBadge";
import type { LearningActivity } from "@/features/learning/api";
import { useSaveActivity } from "@/features/learning/hooks";
import { useSkills } from "@/features/skills/hooks";
import { LEARNING_STATUSES, type LearningStatus } from "@/lib/constants";
import { applyServerErrors, emptyToNull } from "@/lib/form-errors";

const Schema = z.object({
  activity: z.string().trim().min(1, "Required").max(200),
  skill_id: z.string(),
  status: z.enum(LEARNING_STATUSES),
  hours_spent: z
    .string()
    .refine((v) => /^\d+(\.\d)?$/.test(v) && Number(v) <= 10_000, "0–10,000, one decimal"),
  evidence: z.string().max(2000),
});
type Form = z.infer<typeof Schema>;

const toForm = (a?: LearningActivity | null): Form => ({
  activity: a?.activity ?? "",
  skill_id: a?.skill?.id ?? "",
  status: a?.status ?? "planned",
  hours_spent: String(a?.hours_spent ?? 0),
  evidence: a?.evidence ?? "",
});

/** Create an activity, or update progress (hours is the new total; completion date set by the backend). */
export function ActivityDialog({
  open,
  onOpenChange,
  activity,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  activity?: LearningActivity | null;
}) {
  const save = useSaveActivity();
  const skills = useSkills({ page: 1, page_size: 100, sort: "name" });
  const form = useForm<Form>({ resolver: zodResolver(Schema), values: toForm(activity) });
  const e = form.formState.errors;
  const onSubmit = form.handleSubmit((v) => {
    const body = {
      activity: v.activity.trim(),
      status: v.status as LearningStatus,
      hours_spent: Number(v.hours_spent),
      evidence: emptyToNull(v.evidence),
      ...(activity ? {} : { skill_id: v.skill_id || null }),
    };
    save.mutate(
      { ...(activity ? { id: activity.id } : {}), body },
      {
        onSuccess: () => onOpenChange(false),
        onError: (err) => applyServerErrors(err, form.setError, Object.keys(Schema.shape)),
      },
    );
  });
  const skillOptions = (skills.data?.items ?? []).map((s) => ({ value: s.id, label: s.name }));
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={activity ? "Update progress" : "Add learning activity"}
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" form="activity-form" loading={save.isPending}>
            Save
          </Button>
        </>
      }
    >
      <form id="activity-form" onSubmit={onSubmit} noValidate className="grid gap-4 sm:grid-cols-2">
        <Field label="Activity" error={e.activity?.message} className="sm:col-span-2">
          {(p) => <Input {...p} {...form.register("activity")} />}
        </Field>
        {!activity && (
          <Field label="Skill" error={e.skill_id?.message} hint="Optional">
            {(p) => (
              <Select
                {...p}
                placeholder="No linked skill"
                options={skillOptions}
                {...form.register("skill_id")}
              />
            )}
          </Field>
        )}
        <Field label="Status" error={e.status?.message}>
          {(p) => (
            <Select
              {...p}
              options={LEARNING_STATUSES.map((s) => ({
                value: s,
                label: statusLabel("learning", s),
              }))}
              {...form.register("status")}
            />
          )}
        </Field>
        <Field label="Total hours spent" error={e.hours_spent?.message}>
          {(p) => <Input {...p} inputMode="decimal" {...form.register("hours_spent")} />}
        </Field>
        <Field
          label="Evidence"
          error={e.evidence?.message}
          hint="Project link or notes on what you built"
          className="sm:col-span-2"
        >
          {(p) => <Textarea {...p} {...form.register("evidence")} />}
        </Field>
      </form>
    </Dialog>
  );
}
