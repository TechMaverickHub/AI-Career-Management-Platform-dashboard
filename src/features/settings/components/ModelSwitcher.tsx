/** Header shortcut: change the primary provider and its model without opening Settings. */
import { Cpu } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Select, toOptions } from "@/components/ui/form";
import type { AppSettings } from "@/features/settings/api";
import { ModelPicker } from "@/features/settings/components/ModelPicker";
import { useSettings, useUpdateSettings } from "@/features/settings/hooks";
import { asProvider, LLM_PROVIDERS, PROVIDER_NAMES, type LlmProvider } from "@/lib/constants";
import { errorMessage } from "@/lib/errors";
import { useIsOffline } from "@/store/network-store";

function SwitchForm({ settings, onDone }: { settings: AppSettings; onDone: () => void }) {
  const update = useUpdateSettings();
  const offline = useIsOffline();
  const [provider, setProvider] = useState(asProvider(settings.llm.primary_provider));
  const [models, setModels] = useState(settings.llm.models);
  const model = models[provider] ?? "";
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!model.trim()) return;
    update.mutate(
      { primary_provider: provider, models: { [provider]: model.trim() } },
      { onSuccess: onDone },
    );
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <Field label="Provider">
        {(p) => (
          <Select
            {...p}
            options={toOptions(LLM_PROVIDERS, PROVIDER_NAMES)}
            value={provider}
            onChange={(e) => setProvider(e.target.value as LlmProvider)}
          />
        )}
      </Field>
      <ModelPicker
        key={provider}
        provider={provider}
        value={model}
        onChange={(m) => setModels({ ...models, [provider]: m })}
      />
      {update.isError && (
        <p role="alert" className="text-sm text-danger">
          {errorMessage(update.error)}
        </p>
      )}
      <div className="flex justify-end">
        <Button type="submit" loading={update.isPending} disabled={!model.trim() || offline}>
          Switch model
        </Button>
      </div>
    </form>
  );
}

export function ModelSwitcher() {
  const settings = useSettings();
  const [open, setOpen] = useState(false);
  if (!settings.data) return null; // Settings stays reachable from the account menu.
  const { primary_provider: primary, models } = settings.data.llm;
  const current = models[primary] ?? primary;
  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        aria-label={`AI model: ${current}. Change`}
        onClick={() => setOpen(true)}
      >
        <Cpu className="h-4 w-4" aria-hidden />
        <span className="hidden max-w-40 truncate lg:inline">{current}</span>
      </Button>
      <Dialog open={open} onOpenChange={setOpen} title="AI model">
        <SwitchForm settings={settings.data} onDone={() => setOpen(false)} />
      </Dialog>
    </>
  );
}
