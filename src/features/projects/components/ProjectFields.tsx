import { Controller, type UseFormReturn } from "react-hook-form";
import { TagInput } from "@/components/forms/TagInput";
import { Field, Input, Textarea } from "@/components/ui/form";
import type { ProjectForm } from "@/features/projects/project-form";

export function ProjectFields({ form }: { form: UseFormReturn<ProjectForm> }) {
  const errors = form.formState.errors;
  return (
    <>
      <Field label="Name" error={errors.name?.message}>
        {(p) => <Input {...p} {...form.register("name")} />}
      </Field>
      <Field label="Role" error={errors.role?.message}>
        {(p) => <Input {...p} {...form.register("role")} />}
      </Field>
      <Field label="Period" error={errors.period?.message} hint="e.g. 2023 – 2025">
        {(p) => <Input {...p} {...form.register("period")} />}
      </Field>
      <Field
        label="Tech stack"
        error={errors.tech_stack?.message}
        hint="Press Enter or comma after each item."
      >
        {(p) => (
          <Controller
            control={form.control}
            name="tech_stack"
            render={({ field }) => (
              <TagInput {...p} value={field.value} onChange={field.onChange} maxItems={30} />
            )}
          />
        )}
      </Field>
      <Field label="Description" error={errors.description?.message}>
        {(p) => <Textarea {...p} rows={5} {...form.register("description")} />}
      </Field>
      <Field label="URL" error={errors.url?.message}>
        {(p) => <Input {...p} type="url" {...form.register("url")} />}
      </Field>
    </>
  );
}
