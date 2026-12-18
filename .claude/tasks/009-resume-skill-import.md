# Task 009 — Import skills from an uploaded resume (frontend handoff)

Status: 📝 plan written, not implemented. This file is self-contained: give it to the frontend
Claude chat together with the repo. Read `.claude/CLAUDE.md` first; its rules apply.

## Goal
The user uploads a resume (PDF or DOCX). The **browser converts it to Markdown**, sends the
Markdown to the **backend**, which calls **Groq** to extract skills. The dashboard shows the
extracted skills as **pending proposals**; the user selects and approves, and only then are
they saved as ordinary **unverified** skills.

## Decisions already made (do not re-ask)
| Decision | Choice |
|---|---|
| Conversion | In the browser (PDF, DOCX). `.md`/`.txt` are out of scope |
| Groq call | Backend only. The Groq key never reaches the browser or the bundle |
| Extraction scope | Skills only |
| Result handling | Pending proposals, user approves; never auto-verified, never auto-saved |
| Placement | "Import from resume" button on the Skills page, opening a dialog |

## Flow
```
Skills page → [Import from resume] → Dialog
 1. Choose file (PDF/DOCX, ≤ 5 MB)
 2. Convert to Markdown in the browser (lazy-loaded libs)   → "Reading resume…"
 3. POST markdown to backend → Groq extracts skills          → "Extracting skills…"
 4. Review list: checkbox per skill, all pre-selected, labelled "Proposed — not saved yet"
 5. Confirm "Add N skills as unverified" → POST /skills for each (existing endpoint)
 6. Result summary (added / already existed / failed), skills list refreshes
```

## Backend contract (GAP — not in OpenAPI yet)
CLAUDE.md forbids inventing endpoints, so this is a **proposed contract the backend must add**.
Record it in `.claude/api-spec.md` and `.claude/tasks.md` "Backend gaps". Until it exists,
develop against MSW; do **not** add it to `api.generated.ts` by hand — after the backend ships
it, run `npm run api:types` and replace the hand-written types below with `Schema<"…">` aliases.

`POST /api/v1/career-profile/resume/extract-skills` (standard envelope, JWT required)

Request:
```json
{ "filename": "resume.pdf", "markdown": "# Jane Doe\n## Skills\n..." }
```
- `markdown`: 1–100 000 chars. `filename`: ≤ 255 chars, display only.

Response `data`:
```json
{
  "skills": [
    { "name": "Python", "category": "Backend", "proficiency": "advanced",
      "evidence_excerpt": "Built ETL pipelines in Python at Acme (2021–2024)" }
  ],
  "truncated": false
}
```
- `proficiency` ∈ the existing `SKILL_PROFICIENCIES` in `src/lib/constants.ts`, or `null`.
- `category`, `evidence_excerpt` nullable. `evidence_excerpt` is short resume text shown as
  provenance; it is **not** saved as evidence and does not verify anything.
- Errors: 422 validation, 429 rate limit (`retry_after`), 502 `AI_PROVIDER_ERROR`
  (Groq failed/timed out), 503 if no Groq key is configured. Map via `src/lib/errors.ts`
  (add copy for `AI_PROVIDER_ERROR`).
- Backend must not log or persist the resume text beyond the request (privacy).

Saving reuses the existing `POST /skills` (`SkillCreate`: `name`, `category`, `proficiency`).
No batch endpoint is needed; a duplicate name should surface as an API error per skill.

## Architecture
Follow the layering: page → feature hook → feature API → api-client.

New files (all under `src/features/skills/` unless noted):
| File | Purpose |
|---|---|
| `resume/resume-to-markdown.ts` | `resumeToMarkdown(file): Promise<string>`; validates type/size; dispatches by extension + MIME |
| `resume/pdf.ts` | `pdfjs-dist` (dynamic `import()`): per page, group text items by `y` into lines, join with `\n`, pages with a blank line |
| `resume/docx.ts` | `mammoth` (dynamic `import()`): `convertToMarkdown({ arrayBuffer })` |
| `api.ts` (extend) | `skillsApi.extractFromResume(body)` using `apiSend("post", ...)` |
| `hooks.ts` (extend) | `useExtractResumeSkills()` (mutation, `silentErrors`, no invalidation) and `useAddExtractedSkills()` |
| `components/ResumeImportDialog.tsx` | the step machine + file input |
| `components/ExtractedSkillsReview.tsx` | checkbox list, provenance, confirm |
| `pages/SkillsPage.tsx` (edit) | add the button, disabled while offline (like "Add skill") |
| `src/mocks/handlers.ts` (edit) | MSW handler for the new endpoint |

Dependencies: `pdfjs-dist` and `mammoth` (browser-side conversion is required by the chosen
flow and has no native equivalent). Both must be **dynamically imported** so they stay out of
the main bundle. For the pdf.js worker use Vite's URL import:
`import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url"` and set
`GlobalWorkerOptions.workerSrc`. (`npm install pdfjs-dist mammoth` is already done: `package.json` has `pdfjs-dist ^6.5.438` and
`mammoth ^1.13.1`, uncommitted.) **Gotcha:** mammoth ships **no TypeScript types**. Add
`src/types/mammoth.d.ts` declaring `convertToMarkdown(input: { arrayBuffer: ArrayBuffer }): Promise<{ value: string; messages: unknown[] }>`
for the module you import (use `mammoth/mammoth.browser` for the browser build), no `any`.
`convertToMarkdown` exists but is marked deprecated upstream; acceptable here.

Types (hand-written until the backend ships; keep in `api.ts`):
```ts
export interface ExtractedSkill {
  name: string;
  category: string | null;
  proficiency: SkillProficiency | null;
  evidence_excerpt: string | null;
}
export interface ResumeExtraction { skills: ExtractedSkill[]; truncated: boolean }
```

State: wizard step (`choose | converting | extracting | review | saving | done`) and the
selection set are **local component state** (not Zustand, not React Query). The extraction
result is server data but is a one-shot, non-cached preview: keep it in the mutation result,
do not put it in a query key. After saving, invalidate `queryKeys.skills.all` and
`queryKeys.dashboard.all` (same `AFFECTED` list as `useCreateSkill`).

`useAddExtractedSkills`: `Promise.allSettled` over `skillsApi.create` (3 at a time is fine,
sequential also fine); return `{ added, failed: [{name, error}] }`; show failures per skill,
never silently drop. Do not use `useApiMutation`'s `success` toast per skill.

## UI rules (from CLAUDE.md / UI.md)
- Label the review list "Proposed from your resume — not saved yet". Show confidence-free,
  evidence-based provenance: the `evidence_excerpt` under each name. No chain-of-thought.
- Confirmation names the effect: "Add 12 skills as unverified. Nothing is verified until you
  add evidence."
- Never mark a skill verified; saved rows appear with the backend's real `verification_status`.
- Loading (skeleton/progress text), empty ("No skills found in this resume"), error with
  **Retry**, and offline states. Button disabled when `useIsOffline()`.
- Show a notice when `truncated` is true ("Only the first part of the resume was analysed").
- Accessibility: `<input type="file" accept=".pdf,.docx">` with a visible label, status text in
  an `aria-live="polite"` region, checkbox labels = skill names, dialog uses the existing
  `Dialog` (Radix focus trap). Use semantic tokens only, no hard-coded colours.
- Reuse `Dialog`, `Button`, `Checkbox`, `Field` from `src/components/ui`.

## Edge cases
- Wrong type or > 5 MB → inline error before any conversion; no network call.
- Scanned/image-only PDF yields no text → "No readable text found. Scanned resumes aren't
  supported." (no OCR). Same for empty DOCX.
- Password-protected or corrupt PDF/DOCX → catch, friendly error, allow choosing another file.
- Markdown > 100 000 chars → trim client-side to the limit and tell the user, or block; match
  the backend limit.
- Skill names already in the list → backend returns a duplicate error; report as "already
  exists", not as failure. Pre-deselect nothing; let the backend be authoritative.
- User closes the dialog mid-extraction → abort the request (AbortController via the mutation)
  and reset state on reopen.
- Duplicate names within the extraction → dedupe case-insensitively in the review list only.
- Resume text is personal data: never log it, never put it in a URL, query key or storage.

## Security notes
- No Groq key, URL, or model name in the frontend. No direct calls to Groq.
- All HTTP through the one api-client. Resume text only goes in the POST body.
- Do not render `evidence_excerpt` or names as HTML; plain text only.

## Tests (Vitest + RTL + MSW; no live network)
Mock `resume/resume-to-markdown` in the dialog test (pdf.js/mammoth don't run well in jsdom).
1. Rejects wrong type and oversize files without calling the API.
2. Happy path: file → proposals listed with "not saved yet" label → confirm → `POST /skills`
   called once per selected skill → success summary; list query invalidated.
3. Deselecting a skill excludes it from the saves.
4. Extraction error (502) shows error with Retry; Retry re-calls the endpoint.
5. Partial save failure lists the failed skill names.
6. Empty extraction shows the empty state.
7. Unit test for `pdf.ts` line grouping with a fake text-items array (pure function: export
   the grouping helper separately from the pdf.js loading).
Then run: `npm run typecheck && npm run lint && npm run format:check && npm test && npm run build`.

## Checklist
- [ ] Backend gap recorded in `api-spec.md` and `tasks.md`
- [ ] Converters (PDF, DOCX) lazy-loaded, size/type validation
- [ ] API function, hooks, MSW handler
- [ ] Import dialog + review list + confirm
- [ ] Skills page button (offline-disabled)
- [ ] Tests above pass; typecheck, lint, format, build pass
- [ ] Handover sections filled (Summary, Architecture Notes, Client State and Storage Changes
      — "none (local component state only)", API Usage, Backend Changes Needed, Test Results,
      Future Work)

## Backend changes needed (give to the backend chat)
Add `POST /career-profile/resume/extract-skills` per the contract above: Groq call server-side
with a JSON-schema constrained prompt, input cap 100 000 chars, rate limit, no persistence of
resume text, error codes `AI_PROVIDER_ERROR` / 503 when unconfigured.

## Future improvements
OCR for scanned PDFs; extracting experience/education into the profile review flow; attach the
`evidence_excerpt` as real evidence only through the existing `skills/{id}/verify` flow when
the user chooses; `.md`/`.txt` input.
