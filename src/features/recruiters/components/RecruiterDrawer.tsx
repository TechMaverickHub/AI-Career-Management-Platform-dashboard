/** Recruiter detail: contact, conversation history, extracted commitments, follow-ups. */
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { EmptyState, QueryState } from "@/components/feedback/states";
import { DefinitionList, PlainText } from "@/components/common/layout-parts";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Pagination } from "@/components/tables/DataTable";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea, toOptions } from "@/components/ui/form";
import type { Interaction, Recruiter } from "@/features/recruiters/api";
import { useAddInteraction, useDecideActions, useInteractions } from "@/features/recruiters/hooks";
import { INTERACTION_TYPES, type InteractionType } from "@/lib/constants";
import { applyServerErrors, emptyToNull } from "@/lib/form-errors";
import { formatDate, formatDateTime, fromLocalInput, humanize } from "@/lib/formatters";
import { useIsOffline } from "@/store/network-store";

const Schema = z.object({
  interaction_type: z.enum(INTERACTION_TYPES),
  message: z.string().max(10_000),
  interaction_date: z.string(),
  next_follow_up: z.string(),
});
type Form = z.infer<typeof Schema>;
const EMPTY: Form = {
  interaction_type: "message",
  message: "",
  interaction_date: "",
  next_follow_up: "",
};

function AddInteraction({ recruiterId }: { recruiterId: string }) {
  const add = useAddInteraction(recruiterId);
  const offline = useIsOffline();
  const form = useForm<Form>({ resolver: zodResolver(Schema), defaultValues: EMPTY });
  const e = form.formState.errors;
  const onSubmit = form.handleSubmit((v) =>
    add.mutate(
      {
        interaction_type: v.interaction_type as InteractionType,
        message: emptyToNull(v.message),
        interaction_date: fromLocalInput(v.interaction_date),
        next_follow_up: emptyToNull(v.next_follow_up),
      },
      {
        onSuccess: () => form.reset(EMPTY),
        onError: (err) => applyServerErrors(err, form.setError, Object.keys(Schema.shape)),
      },
    ),
  );
  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="grid gap-3 rounded-md border border-border p-3 sm:grid-cols-3"
    >
      <Field label="Type" error={e.interaction_type?.message}>
        {(p) => (
          <Select
            {...p}
            options={toOptions(INTERACTION_TYPES)}
            {...form.register("interaction_type")}
          />
        )}
      </Field>
      <Field label="When" hint="Default: now" error={e.interaction_date?.message}>
        {(p) => <Input {...p} type="datetime-local" {...form.register("interaction_date")} />}
      </Field>
      <Field label="Next follow-up" error={e.next_follow_up?.message}>
        {(p) => <Input {...p} type="date" {...form.register("next_follow_up")} />}
      </Field>
      <Field
        label="Message or summary"
        error={e.message?.message}
        className="sm:col-span-3"
        hint="Commitments (send resume, call tomorrow…) are found by local rules, never by an AI."
      >
        {(p) => <Textarea {...p} {...form.register("message")} />}
      </Field>
      <div className="flex justify-end sm:col-span-3">
        <Button type="submit" size="sm" loading={add.isPending} disabled={offline}>
          Log interaction
        </Button>
      </div>
    </form>
  );
}

function InteractionItem({ recruiterId, item }: { recruiterId: string; item: Interaction }) {
  const decide = useDecideActions(recruiterId);
  const offline = useIsOffline();
  return (
    <li className="flex flex-col gap-2 py-3">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <Badge>{humanize(item.interaction_type)}</Badge>
        <span className="text-muted-foreground">{formatDateTime(item.interaction_date)}</span>
        {item.next_follow_up && (
          <Badge tone="info">Follow up {formatDate(item.next_follow_up)}</Badge>
        )}
        {item.confirmation_status !== "none" && (
          <StatusBadge domain="confirmation" value={item.confirmation_status} />
        )}
      </div>
      <PlainText text={item.message} className="text-sm" />
      {item.extracted_actions.length > 0 && (
        <div className="rounded-md bg-surface-muted p-2 text-sm">
          <p className="mb-1 text-xs font-medium text-muted-foreground">Commitments found</p>
          <ul className="flex flex-col gap-1">
            {item.extracted_actions.map((a) => (
              <li key={a.type + a.evidence}>
                <span className="font-medium">{humanize(a.type)}</span>
                {a.due_date && <span> · due {formatDate(a.due_date)}</span>}
                <span className="text-muted-foreground"> — “{a.evidence}”</span>
              </li>
            ))}
          </ul>
          {item.confirmation_status === "pending" && (
            <div className="mt-2 flex gap-2">
              <Button
                size="sm"
                disabled={offline}
                loading={decide.isPending && decide.variables?.decision === "confirm"}
                onClick={() => decide.mutate({ interactionId: item.id, decision: "confirm" })}
              >
                Confirm
              </Button>
              <Button
                size="sm"
                variant="ghost"
                disabled={offline}
                loading={decide.isPending && decide.variables?.decision === "dismiss"}
                onClick={() => decide.mutate({ interactionId: item.id, decision: "dismiss" })}
              >
                Dismiss
              </Button>
            </div>
          )}
        </div>
      )}
    </li>
  );
}

export function RecruiterDrawer({
  recruiter,
  onClose,
  onEdit,
}: {
  recruiter: Recruiter | null;
  onClose: () => void;
  onEdit: (r: Recruiter) => void;
}) {
  const [page, setPage] = useState(1);
  const query = useInteractions(recruiter?.id ?? "", page);
  if (!recruiter) return null;
  return (
    <Dialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={recruiter.name}
      description={recruiter.company?.name}
      side="right"
    >
      <div className="flex flex-col gap-5">
        <section>
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-sm font-semibold">Contact</h3>
            <Button size="sm" variant="secondary" onClick={() => onEdit(recruiter)}>
              Edit
            </Button>
          </div>
          <DefinitionList
            items={[
              ["Email", recruiter.email ?? "—"],
              ["Phone", recruiter.phone ?? "—"],
              ["Last contacted", formatDateTime(recruiter.last_contacted_at)],
              ["Notes", <PlainText key="n" text={recruiter.notes} />],
            ]}
          />
        </section>
        <section>
          <h3 className="mb-2 text-sm font-semibold">Log an interaction</h3>
          <AddInteraction recruiterId={recruiter.id} />
        </section>
        <section>
          <h3 className="mb-1 text-sm font-semibold">Conversation history</h3>
          <QueryState
            query={query}
            isEmpty={(d) => d.items.length === 0}
            empty={<EmptyState title="No interactions yet" />}
          >
            {(d) => (
              <>
                <ul className="divide-y divide-border">
                  {d.items.map((i) => (
                    <InteractionItem key={i.id} recruiterId={recruiter.id} item={i} />
                  ))}
                </ul>
                <Pagination meta={d.meta} onPage={setPage} />
              </>
            )}
          </QueryState>
        </section>
      </div>
    </Dialog>
  );
}
