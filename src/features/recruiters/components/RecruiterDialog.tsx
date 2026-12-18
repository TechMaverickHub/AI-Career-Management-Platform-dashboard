import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Textarea } from "@/components/ui/form";
import type { Recruiter } from "@/features/recruiters/api";
import { useSaveRecruiter } from "@/features/recruiters/hooks";
import { applyServerErrors, emptyToNull } from "@/lib/form-errors";

const Schema = z.object({
  name: z.string().trim().min(1, "Required").max(200),
  company_name: z.string().max(200),
  email: z
    .string()
    .trim()
    .max(254)
    .refine(
      (v) => v === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),
      "Enter an email like name@domain.com",
    ),
  phone: z
    .string()
    .trim()
    .refine((v) => {
      if (v === "") return true;
      const digits = v.replace(/\D/g, "").length;
      return /^[+()\-.\s\d]+$/.test(v) && digits >= 6 && digits <= 15;
    }, "6–15 digits; + ( ) - . and spaces allowed"),
  notes: z.string().max(5000),
});
type Form = z.infer<typeof Schema>;

const toForm = (r?: Recruiter | null): Form => ({
  name: r?.name ?? "",
  company_name: r?.company?.name ?? "",
  email: r?.email ?? "",
  phone: r?.phone ?? "",
  notes: r?.notes ?? "",
});

export function RecruiterDialog({
  open,
  onOpenChange,
  recruiter,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  recruiter?: Recruiter | null;
}) {
  const save = useSaveRecruiter();
  const form = useForm<Form>({ resolver: zodResolver(Schema), values: toForm(recruiter) });
  const e = form.formState.errors;
  const onSubmit = form.handleSubmit((v) =>
    save.mutate(
      {
        ...(recruiter ? { id: recruiter.id } : {}),
        body: {
          name: v.name.trim(),
          company_name: emptyToNull(v.company_name),
          email: emptyToNull(v.email),
          phone: emptyToNull(v.phone),
          notes: emptyToNull(v.notes),
        },
      },
      {
        onSuccess: () => onOpenChange(false),
        onError: (err) => applyServerErrors(err, form.setError, Object.keys(Schema.shape)),
      },
    ),
  );
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={recruiter ? "Edit recruiter" : "Add recruiter"}
      description="Contact details stay on this machine; they are never sent to an AI or GitHub."
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" form="recruiter-form" loading={save.isPending}>
            Save
          </Button>
        </>
      }
    >
      <form
        id="recruiter-form"
        onSubmit={onSubmit}
        noValidate
        className="grid gap-4 sm:grid-cols-2"
      >
        <Field label="Name" error={e.name?.message}>
          {(p) => <Input {...p} autoComplete="off" {...form.register("name")} />}
        </Field>
        <Field label="Company" error={e.company_name?.message}>
          {(p) => <Input {...p} {...form.register("company_name")} />}
        </Field>
        <Field label="Email" error={e.email?.message}>
          {(p) => <Input {...p} type="email" autoComplete="off" {...form.register("email")} />}
        </Field>
        <Field label="Phone" error={e.phone?.message}>
          {(p) => <Input {...p} type="tel" autoComplete="off" {...form.register("phone")} />}
        </Field>
        <Field label="Notes" error={e.notes?.message} className="sm:col-span-2">
          {(p) => <Textarea {...p} {...form.register("notes")} />}
        </Field>
      </form>
    </Dialog>
  );
}
