/** List-of-strings input: type and press Enter or comma; Backspace on empty removes the last. */
import { X } from "lucide-react";
import { useState, type KeyboardEvent } from "react";
import { cn } from "@/lib/utils";

interface TagInputProps {
  id?: string;
  value: string[];
  onChange: (value: string[]) => void;
  maxItems?: number;
  maxLength?: number;
  placeholder?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean;
}

export function TagInput({
  id,
  value,
  onChange,
  maxItems = 20,
  maxLength = 100,
  placeholder,
  ...aria
}: TagInputProps) {
  const [draft, setDraft] = useState("");

  const add = (raw: string) => {
    const item = raw.trim().slice(0, maxLength);
    if (!item || value.length >= maxItems) return;
    // Case-insensitive duplicates are dropped by the backend too.
    if (value.some((v) => v.toLowerCase() === item.toLowerCase())) return;
    onChange([...value, item]);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      add(draft);
      setDraft("");
    } else if (event.key === "Backspace" && !draft && value.length > 0) {
      onChange(value.slice(0, -1));
    }
  };

  return (
    <div
      className={cn(
        "flex min-h-9 flex-wrap items-center gap-1 rounded-md border border-border-strong bg-surface px-2 py-1",
        aria["aria-invalid"] && "border-danger",
      )}
    >
      {value.map((item) => (
        <span
          key={item}
          className="inline-flex items-center gap-1 rounded bg-surface-muted px-1.5 py-0.5 text-xs"
        >
          {item}
          <button
            type="button"
            className="cursor-pointer text-muted-foreground hover:text-foreground"
            aria-label={`Remove ${item}`}
            onClick={() => onChange(value.filter((v) => v !== item))}
          >
            <X className="h-3 w-3" aria-hidden />
          </button>
        </span>
      ))}
      <input
        id={id}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={onKeyDown}
        onBlur={() => {
          add(draft);
          setDraft("");
        }}
        placeholder={value.length >= maxItems ? `Limit of ${maxItems} reached` : placeholder}
        disabled={value.length >= maxItems}
        className="min-w-32 flex-1 bg-transparent py-1 text-sm outline-none"
        {...aria}
      />
    </div>
  );
}
