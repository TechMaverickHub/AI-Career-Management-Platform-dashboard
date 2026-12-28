/** The opt-in log of AI calls: what was sent, what came back and why it failed. */
import { RefreshCw, Trash2 } from "lucide-react";
import { useState } from "react";
import { DefinitionList, Panel } from "@/components/common/layout-parts";
import { EmptyState, QueryState } from "@/components/feedback/states";
import { DataTable, Pagination, type Column } from "@/components/tables/DataTable";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog, Dialog } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/form";
import type { LlmCall, LlmCallDetail } from "@/features/settings/api";
import {
  useClearLlmCalls,
  useLlmCall,
  useLlmCalls,
  useSettings,
  useUpdateSettings,
} from "@/features/settings/hooks";
import { errorMessage } from "@/lib/errors";
import { formatDateTime, humanize } from "@/lib/formatters";
import { useIsOffline } from "@/store/network-store";

function outcomeBadge(outcome: string) {
  return <Badge tone={outcome === "ok" ? "success" : "danger"}>{humanize(outcome)}</Badge>;
}

/** Indents a JSON reply; anything else (an HTML error page, cut text) is shown as it is. */
function readable(body: string): string {
  try {
    return JSON.stringify(JSON.parse(body), null, 2);
  } catch {
    return body;
  }
}

function TextBlock({ title, text }: { title: string; text: string | null }) {
  if (!text) return null;
  return (
    <section>
      <h3 className="mb-1 text-xs font-medium text-muted-foreground">{title}</h3>
      <pre className="max-h-64 overflow-auto rounded-md bg-surface-muted p-3 text-xs break-words whitespace-pre-wrap">
        {text}
      </pre>
    </section>
  );
}

function CallBody({ call }: { call: LlmCallDetail }) {
  return (
    <div className="flex flex-col gap-4">
      <DefinitionList
        items={[
          ["Outcome", outcomeBadge(call.outcome)],
          ["HTTP status", call.http_status ?? "No response"],
          ["Provider", humanize(call.provider)],
          ["Model", call.model],
          ["Prompt", `${call.prompt_id} ${call.prompt_version} (${call.schema_name})`],
          ["Attempt", call.attempt],
          ["Latency", `${call.latency_ms} ms`],
          ["Time", formatDateTime(call.created_at)],
        ]}
      />
      <TextBlock title="Error" text={call.error_detail} />
      <TextBlock title="Response" text={call.response_body ? readable(call.response_body) : null} />
      <TextBlock title="Request: instructions" text={call.system_text} />
      <TextBlock title="Request: message" text={call.user_text} />
    </div>
  );
}

function CallDrawer({ id, onClose }: { id: string; onClose: () => void }) {
  const call = useLlmCall(id);
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()} title="AI call" side="right">
      <QueryState query={call}>{(data) => <CallBody call={data} />}</QueryState>
    </Dialog>
  );
}

function columns(onOpen: (id: string) => void): Column<LlmCall>[] {
  return [
    { key: "time", header: "Time", cell: (c) => formatDateTime(c.created_at) },
    { key: "prompt", header: "Prompt", cell: (c) => c.prompt_id },
    { key: "model", header: "Model", cell: (c) => `${humanize(c.provider)} · ${c.model}` },
    { key: "attempt", header: "Attempt", cell: (c) => c.attempt, mobile: false },
    { key: "outcome", header: "Outcome", cell: (c) => outcomeBadge(c.outcome) },
    {
      key: "open",
      header: "Details",
      cell: (c) => (
        <Button size="sm" variant="ghost" onClick={() => onOpen(c.id)}>
          View
        </Button>
      ),
    },
  ];
}

function CallList({ enabled }: { enabled: boolean }) {
  const [page, setPage] = useState(1);
  const [failedOnly, setFailedOnly] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const calls = useLlmCalls({ page, page_size: 20, failed_only: failedOnly });
  const clear = useClearLlmCalls();
  const offline = useIsOffline();
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Checkbox
          label="Failed only"
          checked={failedOnly}
          onChange={(e) => {
            setFailedOnly(e.target.checked);
            setPage(1);
          }}
        />
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="secondary"
            loading={calls.isFetching}
            disabled={offline}
            onClick={() => void calls.refetch()}
          >
            <RefreshCw className="h-4 w-4" aria-hidden />
            Refresh
          </Button>
          <Button
            size="sm"
            variant="secondary"
            disabled={offline || !calls.data?.items.length}
            onClick={() => setConfirming(true)}
          >
            <Trash2 className="h-4 w-4" aria-hidden />
            Clear
          </Button>
        </div>
      </div>
      <QueryState query={calls}>
        {(data) =>
          data.items.length === 0 ? (
            <EmptyState
              title="No calls logged"
              description={
                enabled
                  ? "Use an AI feature, then refresh."
                  : "Switch logging on, then use an AI feature."
              }
            />
          ) : (
            <>
              <DataTable
                caption="AI calls"
                columns={columns(setOpenId)}
                rows={data.items}
                rowKey={(c) => c.id}
              />
              <Pagination meta={data.meta} onPage={setPage} />
            </>
          )
        }
      </QueryState>
      {openId && <CallDrawer id={openId} onClose={() => setOpenId(null)} />}
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Clear the AI call log?"
        description="Every logged request and response is deleted. This cannot be undone."
        confirmLabel="Clear log"
        tone="danger"
        onConfirm={async () => {
          await clear.mutateAsync();
          setPage(1);
        }}
      />
    </>
  );
}

export function CallLogPanel() {
  const settings = useSettings();
  const update = useUpdateSettings();
  const offline = useIsOffline();
  const enabled = settings.data?.llm.call_log_enabled ?? false;
  return (
    <Panel title="AI call log">
      <div className="flex flex-col gap-3">
        <Checkbox
          label="Log AI requests and responses"
          checked={enabled}
          disabled={!settings.data || update.isPending || offline}
          onChange={(e) => update.mutate({ call_log_enabled: e.target.checked })}
        />
        <p className="text-xs text-muted-foreground">
          For debugging. Stores the text sent to the model and its reply, including resume and chat
          text (emails, phone numbers and links are masked, names are not). The newest 200 attempts
          are kept.
        </p>
        {update.isError && (
          <p role="alert" className="text-sm text-danger">
            {errorMessage(update.error)}
          </p>
        )}
        <CallList enabled={enabled} />
      </div>
    </Panel>
  );
}
