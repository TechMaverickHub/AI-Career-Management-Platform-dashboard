import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { Panel } from "@/components/common/layout-parts";
import { TagInput } from "@/components/forms/TagInput";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/form";
import type { CareerProfile } from "@/features/career-profile/api";
import { useSaveCareerProfile } from "@/features/career-profile/hooks";
import {
  CareerProfileSchema,
  PROFILE_FIELDS,
  toForm,
  toInput,
  type CareerProfileForm,
} from "@/features/career-profile/schemas";
import { applyServerErrors } from "@/lib/form-errors";
import { useIsOffline } from "@/store/network-store";

const LISTS = [
  ["target_roles", "Target roles", "e.g. Backend Engineer"],
  ["preferred_locations", "Preferred locations", "e.g. Bengaluru, Remote"],
  ["preferred_company_types", "Preferred company types", "e.g. Product, Startup"],
] as const;

export function ProfileForm({ profile }: { profile: CareerProfile }) {
  const save = useSaveCareerProfile();
  const offline = useIsOffline();
  const form = useForm<CareerProfileForm>({
    resolver: zodResolver(CareerProfileSchema),
    defaultValues: toForm(profile),
  });
  const { errors, isDirty } = form.formState;

  const onSubmit = form.handleSubmit((values) =>
    save.mutate(toInput(values), {
      onSuccess: (result) => form.reset(toForm(result.data)),
      onError: (error) => applyServerErrors(error, form.setError, PROFILE_FIELDS),
    }),
  );

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <Panel title="Career direction">
        <div className="grid gap-4 md:grid-cols-2">
          {LISTS.map(([name, label, placeholder]) => (
            <Field key={name} label={label} error={errors[name]?.message} hint="Press Enter to add">
              {(p) => (
                <Controller
                  control={form.control}
                  name={name}
                  render={({ field }) => (
                    <TagInput
                      {...p}
                      value={field.value}
                      onChange={field.onChange}
                      placeholder={placeholder}
                    />
                  )}
                />
              )}
            </Field>
          ))}
          <Field label="Experience (years)" error={errors.experience_years?.message}>
            {(p) => <Input {...p} inputMode="decimal" {...form.register("experience_years")} />}
          </Field>
        </div>
      </Panel>
      <Panel title="Salary (private, never shared)">
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Current salary (₹/year)" error={errors.current_salary?.message}>
            {(p) => <Input {...p} inputMode="numeric" {...form.register("current_salary")} />}
          </Field>
          <Field label="Expected salary (₹/year)" error={errors.expected_salary?.message}>
            {(p) => <Input {...p} inputMode="numeric" {...form.register("expected_salary")} />}
          </Field>
        </div>
      </Panel>
      <Panel title="Career goals">
        <Field label="Goals" error={errors.career_goals?.message} hint="Up to 2,000 characters">
          {(p) => <Textarea {...p} rows={5} {...form.register("career_goals")} />}
        </Field>
      </Panel>
      <div className="flex justify-end gap-2">
        <Button
          variant="secondary"
          disabled={!isDirty || save.isPending}
          onClick={() => form.reset(toForm(profile))}
        >
          Discard changes
        </Button>
        <Button type="submit" loading={save.isPending} disabled={!isDirty || offline}>
          Save profile
        </Button>
      </div>
    </form>
  );
}
