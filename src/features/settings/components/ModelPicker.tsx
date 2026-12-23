/** A provider's model: a dropdown of what it offers, or free text while that cannot be read. */
import { Field, Input, Select, toOptions } from "@/components/ui/form";
import { useProviderModels } from "@/features/settings/hooks";
import { PROVIDER_NAMES, type LlmProvider } from "@/lib/constants";

interface ModelPickerProps {
  provider: LlmProvider;
  value: string;
  onChange: (model: string) => void;
}

export function ModelPicker({ provider, value, onChange }: ModelPickerProps) {
  const models = useProviderModels(provider);
  const offered = models.data?.models ?? [];
  // The saved model stays selectable even if the provider no longer lists it.
  const options = value && !offered.includes(value) ? [value, ...offered] : offered;
  const hint = models.isError ? "Model list unavailable: type the model id." : undefined;
  return (
    <Field
      label={`${PROVIDER_NAMES[provider]} model`}
      error={value.trim() ? undefined : "Required"}
      hint={hint}
    >
      {(p) =>
        offered.length > 0 ? (
          <Select
            {...p}
            options={toOptions(options, Object.fromEntries(options.map((m) => [m, m])))}
            value={value}
            onChange={(e) => onChange(e.target.value)}
          />
        ) : (
          <Input {...p} value={value} maxLength={100} onChange={(e) => onChange(e.target.value)} />
        )
      }
    </Field>
  );
}
