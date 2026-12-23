# Task 012: Projects and question bank (frontend handoff)

Status: 📝 planned. Read `.claude/CLAUDE.md` first; its rules apply.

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
- [ ] API types aliases, feature `api.ts`/`hooks.ts`, mocks
- [ ] Projects list, detail, form
- [ ] Resume import (conversion moved to `lib`)
- [ ] Question bank and revision
- [ ] Generate and pick
- [ ] Tests, typecheck, lint, format, build; docs (`api-spec.md`, `tasks.md`)
