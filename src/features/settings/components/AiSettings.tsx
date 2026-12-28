import { Activity } from "lucide-react";
import { useState, type FormEvent } from "react";
import { EmptyState, ErrorState, LoadingBlock, QueryState } from "@/components/feedback/states";
import { DefinitionList, Panel } from "@/components/common/layout-parts";
import { DataTable, type Column } from "@/components/tables/DataTable";
import { Badge, type Tone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Select, toOptions } from "@/components/ui/form";
import type { AppSettings, ProviderStatus } from "@/features/settings/api";
import { CallLogPanel } from "@/features/settings/components/CallLogPanel";
import { ModelPicker } from "@/features/settings/components/ModelPicker";
import { useProviderStatus, useSettings, useUpdateSettings } from "@/features/settings/hooks";
import { asProvider, LLM_PROVIDERS, type LlmProvider } from "@/lib/constants";
import { errorMessage } from "@/lib/errors";
import { formatDateTime, humanize } from "@/lib/formatters";
import { useIsOffline } from "@/store/network-store";

const STATUS_TONE: Record<ProviderStatus["status"], Tone> = {
  ok: "success",
  unreachable: "danger",
  unauthorized: "danger",
  not_configured: "neutral",
  error: "danger",
};

function LlmForm({ settings }: { settings: AppSettings }) {
  const update = useUpdateSettings();
  const offline = useIsOffline();
  const [primary, setPrimary] = useState(asProvider(settings.llm.primary_provider));
  const [fallback, setFallback] = useState(settings.llm.fallback_enabled);
  const [models, setModels] = useState(settings.llm.models);
  const valid = LLM_PROVIDERS.every((name) => models[name]?.trim());
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    update.mutate({
      primary_provider: primary,
      fallback_enabled: fallback,
      models: Object.fromEntries(LLM_PROVIDERS.map((name) => [name, models[name]?.trim()])),
    });
  };
  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
      <Field label="Primary provider">
        {(p) => (
          <Select
            {...p}
            options={toOptions(LLM_PROVIDERS, {
              groq: "Groq (free plan)",
              ollama: "Ollama (local)",
              openrouter: "OpenRouter (free models)",
            })}
            value={primary}
            onChange={(e) => setPrimary(e.target.value as LlmProvider)}
          />
        )}
      </Field>
      <div className="flex items-end pb-2">
        <Checkbox
          label="Fall back to the other providers (free only)"
          checked={fallback}
          onChange={(e) => setFallback(e.target.checked)}
        />
      </div>
      {LLM_PROVIDERS.map((name) => (
        <ModelPicker
          key={name}
          provider={name}
          value={models[name] ?? ""}
          onChange={(model) => setModels((current) => ({ ...current, [name]: model }))}
        />
      ))}
      {update.isError && (
        <p role="alert" className="text-sm text-danger sm:col-span-2">
          {errorMessage(update.error)}
        </p>
      )}
      <div className="flex justify-end sm:col-span-2">
        <Button type="submit" loading={update.isPending} disabled={!valid || offline}>
          Save AI settings
        </Button>
      </div>
    </form>
  );
}

const providerColumns: Column<ProviderStatus>[] = [
  {
    key: "name",
    header: "Provider",
    cell: (p) => <span className="font-medium">{humanize(p.name)}</span>,
  },
  { key: "role", header: "Role", cell: (p) => humanize(p.role) },
  { key: "model", header: "Model", cell: (p) => p.model },
  {
    key: "status",
    header: "Status",
    cell: (p) => <Badge tone={STATUS_TONE[p.status] ?? "neutral"}>{humanize(p.status)}</Badge>,
  },
  {
    key: "available",
    header: "Model available",
    cell: (p) => (p.model_available === null ? "Unknown" : p.model_available ? "Yes" : "No"),
  },
  {
    key: "latency",
    header: "Latency",
    cell: (p) => (p.latency_ms === null ? "—" : `${p.latency_ms} ms`),
  },
];

function ProviderCheck() {
  const providers = useProviderStatus();
  const offline = useIsOffline();
  return (
    <Panel
      title="Provider health"
      actions={
        <Button
          size="sm"
          variant="secondary"
          loading={providers.isFetching}
          disabled={offline}
          onClick={() => void providers.refetch()}
        >
          <Activity className="h-4 w-4" aria-hidden />
          Check now
        </Button>
      }
    >
      {providers.isError ? (
        <ErrorState error={providers.error} onRetry={() => void providers.refetch()} />
      ) : providers.data ? (
        <>
          <DataTable
            caption="LLM providers"
            columns={providerColumns}
            rows={providers.data}
            rowKey={(p) => p.name}
          />
          <p className="mt-2 text-xs text-muted-foreground">
            Checked {formatDateTime(providers.data[0]?.checked_at)}
          </p>
        </>
      ) : providers.isFetching ? (
        <LoadingBlock rows={2} />
      ) : (
        <EmptyState title="Not checked yet" description="Checking calls each provider live." />
      )}
    </Panel>
  );
}

export function AiSettings() {
  const settings = useSettings();
  return (
    <div className="flex flex-col gap-4">
      <Panel title="Language models">
        <QueryState query={settings}>
          {(s) => (
            <div className="flex flex-col gap-4">
              <LlmForm key={s.updated_at} settings={s} />
              <DefinitionList
                items={[
                  [
                    "Groq API key",
                    s.environment.groq_api_key_set ? "Set in backend .env (hidden)" : "Not set",
                  ],
                  [
                    "OpenRouter API key",
                    s.environment.openrouter_api_key_set
                      ? "Set in backend .env (hidden)"
                      : "Not set",
                  ],
                  ["LLM timeout", `${s.environment.llm_timeout_seconds} s`],
                  ["Session length", `${s.environment.jwt_expires_minutes} min`],
                  ["Log level", s.environment.log_level],
                ]}
              />
            </div>
          )}
        </QueryState>
      </Panel>
      <ProviderCheck />
      <CallLogPanel />
    </div>
  );
}
