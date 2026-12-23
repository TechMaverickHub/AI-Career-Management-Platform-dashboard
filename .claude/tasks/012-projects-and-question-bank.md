# Task 012: Projects and question bank (frontend handoff)

Status: ✅ done; 73 tests pass, typecheck, lint and build green. Read `.claude/CLAUDE.md` first; its rules apply.

## Goal
Keep my projects (typed or imported from a resume), keep a question bank (general and per
project, typed or AI-proposed), and revise the questions that are due.

## Already done, do not rebuild
Model switching (task 011). Resume skill import (task 009). `src/types/api.generated.ts`
already contains the types below (regenerated in task 011); use `Schema<"…">` aliases.

## Backend needed
API repo branch `task/027-model-switching` (contains 025 and 026), migrated with
`uv run alembic upgrade head`. All routes are under `/api/v1`, need the JWT and use the
standard envelope. Develop and test against MSW.

## API

### Projects
| Method, path | Body / query | Returns |
|---|---|---|
| `GET projects` | `page`, `page_size`, `q` | `Project[]` + meta, newest first |
| `POST projects` | `ProjectCreate` | 201 `Project`; 409 name already used |
| `GET/PATCH/DELETE projects/{id}` | PATCH: partial | `Project`; 404, 409 |

`ProjectCreate`: `name` (1–200, required), `description` (≤ 5000), `role` (≤ 200), `period`
(free text, ≤ 100), `tech_stack` (≤ 30 items, each ≤ 100), `url` (must start `http://` or
`https://`). Optional fields are `null` to clear; `name` and `tech_stack` cannot be null.
`Project` adds `id`, `created_at`, `updated_at`. Deleting a project keeps its questions.

### Import projects from a resume
`POST career-profile/resume/extract-projects`, body `{filename?, markdown}` (same as
`extract-skills`) → `{projects: ProjectCreate[], truncated}`. **Nothing is saved**: post each
selected project to `POST projects` unchanged. 409 there means it already exists. 503
`PROVIDER_UNAVAILABLE` / `PROVIDER_QUOTA_EXCEEDED`. `url` is always null.

### Questions
| Method, path | Body / query | Returns |
|---|---|---|
| `GET questions` | `page`, `page_size`, `due`, `project_id`, `skill_id`, `interview_id`, `q`, `sort` | `Question[]` + meta |
| `POST questions` | `{question, answer?, skill_id?, interview_id?, project_id?}` | 201 `Question` |
| `GET/PATCH/DELETE questions/{id}` | PATCH: partial | `Question` |
| `POST questions/{id}/review` | `{result: "knew" \| "forgot"}` | `Question`; 409 not due |

`question` 1–1000 chars, `answer` ≤ 10000. `sort`: `due_on` (default), `created_at`,
`forgot_count`, `-` prefix for descending. `due=true` is today's revision list.
`Question`: `id, question, answer, skill, interview_id, project_id, box (0–5), due_on,
review_count, forgot_count, last_reviewed_at, created_at, updated_at`.
The backend owns the schedule: show `box`/`due_on`, never compute them.

### Generate questions for a project
`POST projects/{id}/questions/generate`, no body →
`{questions: [{question, kind, technology, hint}]}`; `kind` is `architecture | decision |
technical | challenge | behavioral`; `technology` may be null. **Nothing is saved**: post each
selected one to `POST questions` with `{question, project_id}`. `hint` is guidance, not an
answer: do not save it as `answer`. The list can be empty (all already saved). 409: the
project has no description and no tech stack. 503 as above.

## Screens

### `/projects` (new, sidebar "Projects")
- List with search, "Add project" (dialog; `TagInput` for the tech stack), row opens detail.
- "Import from resume": choose PDF/DOCX → convert in the browser → extract → review list with
  checkboxes, labelled "Proposed — not saved yet" → save selected → summary (added / already
  existed / failed).

### `/projects/:id` (new)
- Details with Edit and Delete (confirm: "Its questions are kept, without the project").
- Project questions (`GET questions?project_id=`): add, edit, delete.
- "Generate questions": pending list with kind, technology and hint, **none preselected** →
  "Save selected". Disabled, with the reason, when there is no description and no tech stack.

### `/questions` (new, sidebar "Question bank")
- Tabs "Due today" (`due=true`) and "All" (search, project filter, sort).
- Revision: show the question, "Show answer", then "I knew it" / "I forgot". After a review,
  invalidate the list. On 409 just refetch (already reviewed).
- Add / edit / delete. Answer is optional; offer "add an answer" when empty.

## Architecture
- Features `src/features/projects` and `src/features/questions`: `api.ts`, `hooks.ts`,
  `pages/`, `components/`. The question form and list are shared by both pages: they live in
  `questions` and take an optional `projectId`.
- Move `features/skills/resume/` (conversion) to `src/lib/resume/`, since two features now use
  it; keep its tests passing.
- Add `queryKeys.projects` and `queryKeys.questions`; routes in `app/router.tsx`; nav entries
  in `layouts/nav.ts`; MSW handlers and fixtures in `src/mocks`.
- Every data page: loading, empty, error with retry, offline. Disable writes offline.

## Edge cases and security
- Render question, answer and project text as plain text. Open `url` with `rel="noreferrer"`.
- Saving several proposals: save one by one, report each failure, never retry automatically.
- Say before import and generate that the text goes to the AI provider; emails, links and
  phone numbers are masked, names are not.

## Tests (Vitest + RTL + MSW)
Import saves only the selected projects and reports a 409; generated questions are not saved
until selected, and are posted with `project_id`; review hides the answer until asked and
handles 409; delete confirmation; generate disabled or 409 message.

## Out of scope
Progress charts, AI-written answers, follow-up interview about a project.

## Checklist
- [x] API types aliases, feature `api.ts`/`hooks.ts`, mocks
- [x] Projects list, detail, form
- [x] Resume import (conversion moved to `lib`)
- [x] Question bank and revision
- [x] Generate and pick
- [x] Tests, typecheck, lint, format, build; docs (`api-spec.md`, `tasks.md`)

## Implementation record

Scope follows the API repo's `docs/frontend-question-bank-and-projects.md` as well as this file,
so it also has: skill, interview and due filters, "Note a question I was asked" on an interview,
a due-count badge in the sidebar, and editable resume proposals.

### Decisions and deviations
- Revision and the badge share one query (`due=true&page_size=1`): the next card plus
  `meta.total`. This replaces the handoff's batch of 100; the behaviour is the same and there is
  no batch cursor to keep correct. Review stays pending until the next card has loaded.
- Shared by two features now: `lib/resume/` (conversion), `components/forms/ResumeFileStep`
  (pick, read, extract, retry) and `lib/save-each.ts` (save proposals one by one). The skill
  import uses all three.
- The question pickers load one page of 100 skills, interviews and projects. A link beyond
  that shows as "Current selection" and is kept.

### Summary
`/projects`, `/projects/:id` and `/questions`, with resume import, AI question proposals and
daily revision.

### Architecture Notes
Features `projects` and `questions`; the question form and list live in `questions` and are
reused by the project and interview pages. The revision schedule is only displayed.

### Client State and Storage Changes
Query keys `projects` and `questions`. No new store or browser storage.

### API Usage
See `api-spec.md`, task 012. No backend gap found.

### Backend Changes Needed
None.

### Test Results
8 new tests (`projects.test.tsx`, `questions.test.tsx`); 73 of 73 pass with
`npx vitest run --maxWorkers=1`. At default parallelism on this machine, several tests
(including older ones) time out waiting for the first lazy page. Typecheck, lint and build pass.
`format:check` reports 19 untouched files that are CRLF in the working tree
(`core.autocrlf=true`). Not run: e2e, and a manual pass against a live backend.

### Future Work
A signed-in pass against the real backend; a `.gitattributes` with `eol=lf`; a longer test
`asyncUtilTimeout` or fewer workers.
