import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link } from "react-router";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea, toOptions } from "@/components/ui/form";
import type { Skill } from "@/features/skills/api";
import { useCreateSkill, useUpdateSkill, useVerifySkill } from "@/features/skills/hooks";
import { EVIDENCE_SOURCE_TYPES, SKILL_PROFICIENCIES, type SkillProficiency } from "@/lib/constants";
import { errorDetail, errorMessage, isApiError } from "@/lib/errors";
import { applyServerErrors, emptyToNull } from "@/lib/form-errors";

const SkillSchema = z.object({
  name: z.string().trim().min(1, "Enter a name").max(100),
  category: z.string().max(50),
  proficiency: z.string(),
});
type SkillForm = z.infer<typeof SkillSchema>;

interface SkillDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  skill?: Skill | null;
}

export function SkillDialog({ open, onOpenChange, skill }: SkillDialogProps) {
  const create = useCreateSkill();
  const update = useUpdateSkill();
  const [draftId, setDraftId] = useState<string | null>(null);
  const form = useForm<SkillForm>({
    resolver: zodResolver(SkillSchema),
    values: {
      name: skill?.name ?? "",
      category: skill?.category ?? "",
      proficiency: skill?.proficiency ?? "",
    },
  });
  const errors = form.formState.errors;
  const pending = create.isPending || update.isPending;

  const close = (next: boolean) => {
    if (!next) setDraftId(null);
    onOpenChange(next);
  };

  const onSubmit = form.handleSubmit((values) => {
    const body = {
      name: values.name.trim(),
      category: emptyToNull(values.category),
      proficiency: (values.proficiency || null) as SkillProficiency | null,
    };
    const onError = (error: unknown) => {
      if (isApiError(error) && error.code === "APPROVAL_REQUIRED") {
        setDraftId(errorDetail(error, "recommendation_id") ?? "");
        return;
      }
      applyServerErrors(error, form.setError, ["name", "category", "proficiency"]);
    };
    if (skill) update.mutate({ id: skill.id, body }, { onSuccess: () => close(false), onError });
    else create.mutate(body, { onSuccess: () => close(false), onError });
  });

  return (
    <Dialog
      open={open}
      onOpenChange={close}
      title={skill ? "Edit skill" : "Add skill"}
      footer={
        <>
          <Button variant="secondary" onClick={() => close(false)}>
            Cancel
          </Button>
          <Button type="submit" form="skill-form" loading={pending}>
            {skill ? "Save" : "Add skill"}
          </Button>
        </>
      }
    >
      {draftId !== null && (
        <div
          role="alert"
          className="mb-4 rounded-md bg-warning-muted px-3 py-2 text-sm text-warning"
        >
          This skill is verified, so a name or proficiency change needs your approval. A draft was
          created — nothing has changed yet.{" "}
          <Link
            to="/profile-optimizer?section=verified_skill&status=pending"
            className="font-medium underline"
          >
            Review the draft
          </Link>
        </div>
      )}
      <form id="skill-form" onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <Field label="Name" error={errors.name?.message}>
          {(p) => <Input {...p} {...form.register("name")} />}
        </Field>
        <Field label="Category" error={errors.category?.message} hint="e.g. Backend, Cloud">
          {(p) => <Input {...p} {...form.register("category")} />}
        </Field>
        <Field label="Proficiency" error={errors.proficiency?.message}>
          {(p) => (
            <Select
              {...p}
              placeholder="Not set"
              options={toOptions(SKILL_PROFICIENCIES)}
              {...form.register("proficiency")}
            />
          )}
        </Field>
      </form>
    </Dialog>
  );
}

const EvidenceSchema = z.object({
  source_type: z.enum(EVIDENCE_SOURCE_TYPES),
  source_reference: z.string().max(500),
  evidence_description: z.string().trim().min(1, "Describe the evidence").max(2000),
});
type EvidenceForm = z.infer<typeof EvidenceSchema>;

/** "Request verification": the user records evidence; the backend marks the skill verified. */
export function VerifyDialog({
  skill,
  onOpenChange,
}: {
  skill: Skill | null;
  onOpenChange: (open: boolean) => void;
}) {
  const verify = useVerifySkill();
  const form = useForm<EvidenceForm>({
    resolver: zodResolver(EvidenceSchema),
    defaultValues: { source_type: "project", source_reference: "", evidence_description: "" },
  });
  const errors = form.formState.errors;
  const onSubmit = form.handleSubmit((values) => {
    if (!skill) return;
    verify.mutate(
      { id: skill.id, body: { ...values, source_reference: emptyToNull(values.source_reference) } },
      {
        onSuccess: () => {
          form.reset();
          onOpenChange(false);
        },
        onError: (error) =>
          applyServerErrors(error, form.setError, [
            "source_type",
            "source_reference",
            "evidence_description",
          ]),
      },
    );
  });
  return (
    <Dialog
      open={skill !== null}
      onOpenChange={onOpenChange}
      title={`Add evidence for ${skill?.name ?? ""}`}
      description="Work or project evidence marks the skill verified. More evidence can be added later."
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" form="evidence-form" loading={verify.isPending}>
            Record evidence
          </Button>
        </>
      }
    >
      <form id="evidence-form" onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <Field label="Evidence type" error={errors.source_type?.message}>
          {(p) => (
            <Select
              {...p}
              options={toOptions(EVIDENCE_SOURCE_TYPES)}
              {...form.register("source_type")}
            />
          )}
        </Field>
        <Field
          label="Reference"
          error={errors.source_reference?.message}
          hint="Optional: certificate id, repository name"
        >
          {(p) => <Input {...p} {...form.register("source_reference")} />}
        </Field>
        <Field label="Description" error={errors.evidence_description?.message}>
          {(p) => <Textarea {...p} {...form.register("evidence_description")} />}
        </Field>
        {verify.isError && !form.formState.errors.evidence_description && (
          <p role="alert" className="text-sm text-danger">
            {errorMessage(verify.error)}
          </p>
        )}
      </form>
    </Dialog>
  );
}
