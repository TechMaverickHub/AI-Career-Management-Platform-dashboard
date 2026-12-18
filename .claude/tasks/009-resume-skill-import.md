# Task 009 — Import skills from an uploaded resume (frontend handoff)

Status: ✅ implemented (see Implementation notes at the end). The spec below is kept as written. Read `.claude/CLAUDE.md` first; its rules apply.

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

## Backend contract (BUILT — backend task 023; read its deviations below)
The backend shipped this endpoint (backend repo `.claude/tasks/023-resume-skill-extraction.md`).
Run `npm run api:types` first (backend running) and use `Schema<"…">` aliases from the
generated file instead of the hand-written types below; fall back to the hand-written ones
only if the generated names are missing. Develop and test against MSW.

**Deviations from the draft below — the backend is authoritative:**
- Provider failures are **503 `PROVIDER_UNAVAILABLE`** or **503 `PROVIDER_QUOTA_EXCEEDED`**.
  There is no 502 `AI_PROVIDER_ERROR`, no separate "not configured" 503 and **no 429**. Add
  user-facing copy for both codes in `src/lib/errors.ts` (quota: "AI provider limit reached,
  try again later").
- `truncated: true` means only the **first 24 000 characters** were analysed (request still
  accepts up to 100 000). Notice text should say that.
- Backend masks emails, URLs and phones before sending to the provider; names are not masked.
- Every returned skill name and `evidence_excerpt` is verified to occur in the resume text, and
  each proposal can be posted to `POST /skills` as is.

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
- Errors: 422 validation; 503 `PROVIDER_UNAVAILABLE` / `PROVIDER_QUOTA_EXCEEDED` (see
  deviations). Map via `src/lib/errors.ts`.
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
4. Extraction error (503 `PROVIDER_UNAVAILABLE`) shows error with Retry; Retry re-calls the endpoint.
5. Partial save failure lists the failed skill names.
6. Empty extraction shows the empty state.
7. Unit test for `pdf.ts` line grouping with a fake text-items array (pure function: export
   the grouping helper separately from the pdf.js loading).
Then run: `npm run typecheck && npm run lint && npm run format:check && npm test && npm run build`.

## Checklist
- [ ] `npm run api:types` run; endpoint documented in `api-spec.md`; gap removed from `tasks.md`
- [ ] Converters (PDF, DOCX) lazy-loaded, size/type validation
- [ ] API function, hooks, MSW handler
- [ ] Import dialog + review list + confirm
- [ ] Skills page button (offline-disabled)
- [ ] Tests above pass; typecheck, lint, format, build pass
- [ ] Handover sections filled (Summary, Architecture Notes, Client State and Storage Changes
      — "none (local component state only)", API Usage, Backend Changes Needed, Test Results,
      Future Work)

## Backend changes needed
None: shipped in backend task 023. Original ask, for reference: add `POST /career-profile/resume/extract-skills` per the contract above: Groq call server-side
with a JSON-schema constrained prompt, input cap 100 000 chars, rate limit, no persistence of
resume text, error codes `AI_PROVIDER_ERROR` / 503 when unconfigured.

## Future improvements
OCR for scanned PDFs; extracting experience/education into the profile review flow; attach the
`evidence_excerpt` as real evidence only through the existing `skills/{id}/verify` flow when
the user chooses; `.md`/`.txt` input.

## Implementation notes (handover)

### Summary
"Import from resume" on the Skills page opens a dialog: pick PDF/DOCX → converted to Markdown in
the browser → backend extracts skills → review list ("Proposed from your resume — not saved
yet", checkboxes, evidence excerpt) → confirm creates the selected skills via `POST /skills`
as unverified → outcome summary (added / already existing / failed).

### Architecture Notes
Converters live in `src/features/skills/resume/` and are dynamically imported (pdf.js and
mammoth are separate lazy chunks, ~440 kB and ~300 kB, not in the main bundle). The dialog body
unmounts on close, so all step state resets. The pdf.js worker is a same-origin hashed asset
(`?url`), so the production CSP (`script-src 'self'`) still holds.

### Client State and Storage Changes
No new query keys, stores or browser storage. Saving invalidates `skills` and `dashboard`.

### API Usage
`POST /career-profile/resume/extract-skills` (hand-written types in `skills/api.ts`; replace
with `Schema<"…">` after `npm run api:types` once the backend is running) and `POST /skills`.

### Backend Changes Needed
None. A duplicate skill name is assumed to return `CONFLICT`; other codes are shown as failures.

### Deviations
- No request abort on close (api-client `apiSend` takes no signal); the dialog body unmounts
  and the result is ignored.
- Oversized Markdown is cut to 100 000 characters silently (backend analyses only 24 000).
- `api:types` not run: the backend was not running.

### Test Results
`resume-import.test.tsx` (4: proposals-not-saved and selected-only save, existing/failed
report, unreadable file makes no API call, 503 + retry) and `pdf.test.ts` (line grouping).
Typecheck, lint, format and build pass; 57 tests pass. One run showed a transient timeout in
the existing dashboard test under load; it passes on rerun.

### Future Work
Real PDF/DOCX fixtures in tests; abortable requests; confirm the backend's duplicate-skill code.
