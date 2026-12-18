import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/form";
import type { ExtractedSkill } from "@/features/skills/api";
import { humanize } from "@/lib/formatters";

interface Props {
  skills: ExtractedSkill[];
  truncated: boolean;
  saving: boolean;
  onConfirm: (selected: ExtractedSkill[]) => void;
  onCancel: () => void;
}

/** Proposals only: nothing is saved until the user confirms, and saved skills stay unverified. */
export function ExtractedSkillsReview({ skills, truncated, saving, onConfirm, onCancel }: Props) {
  // The same skill can appear twice in a resume; keep the first, compare case-insensitively.
  const [unique] = useState(() => [
    ...new Map(skills.map((s) => [s.name.trim().toLowerCase(), s])).values(),
  ]);
  const [selected, setSelected] = useState(() => new Set(unique.map((s) => s.name)));
  const chosen = unique.filter((s) => selected.has(s.name));

  const toggle = (name: string, on: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (on) next.add(name);
      else next.delete(name);
      return next;
    });

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm font-medium">Proposed from your resume — not saved yet</p>
      {truncated && (
        <p role="status" className="rounded-md bg-warning-muted px-3 py-2 text-sm text-warning">
          Only the first part of the resume was analysed, so some skills may be missing.
        </p>
      )}
      <ul className="flex flex-col gap-3">
        {unique.map((s, i) => (
          <li key={s.name}>
            <Checkbox
              label={s.name}
              checked={selected.has(s.name)}
              aria-describedby={`skill-detail-${i}`}
              onChange={(e) => toggle(s.name, e.target.checked)}
            />
            <p id={`skill-detail-${i}`} className="ml-6 text-xs text-muted-foreground">
              {[s.category, s.proficiency && humanize(s.proficiency)].filter(Boolean).join(" · ")}
              {s.evidence_excerpt && <span className="block italic">“{s.evidence_excerpt}”</span>}
            </p>
          </li>
        ))}
      </ul>
      <p className="text-sm text-muted-foreground">
        Adding creates {chosen.length} skill{chosen.length === 1 ? "" : "s"} as unverified. Nothing
        is verified until you add evidence.
      </p>
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onCancel} disabled={saving}>
          Cancel
        </Button>
        <Button onClick={() => onConfirm(chosen)} disabled={chosen.length === 0} loading={saving}>
          Add {chosen.length} skill{chosen.length === 1 ? "" : "s"} as unverified
        </Button>
      </div>
    </div>
  );
}
