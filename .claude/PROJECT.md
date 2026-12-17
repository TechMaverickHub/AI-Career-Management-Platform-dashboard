# AI Career Management Platform — Dashboard — Project Context

The React frontend of a personal, single-user, AI-assisted career management platform. It
presents the user's career profile, Naukri profile optimizer, jobs and match scores, application
pipeline, recruiter CRM, skills, learning, interviews, AI assistant, notifications, approvals
and settings. The data and every business rule live in the FastAPI backend
(`AI-Career-Management-Platform-api`); this app shows them and sends the user's decisions back.

The AI proposes; **the user decides**. The UI must never present an AI proposal as an executed
action, and never present an update as complete before the backend says it is verified.

## Problems it solves

1. **One clear place to run the job search.** Every module of the backend in one responsive
   dashboard, instead of spreadsheets and chats.
2. **Honest status.** Approved, queued, filled in the browser, saved by the user and verified are
   different states and look different.
3. **Safe approvals.** Sensitive actions are reviewed (compare before/after) and confirmed
   before the request is sent.
4. **Usable offline.** Cached data stays readable, the offline state is visible, and the UI
   never claims unsynchronised changes are stored remotely.

## This repo: `AI-Career-Management-Platform-dashboard`

**Scope = the React frontend only**: a Vite + React 19 + TypeScript SPA. No business logic, no
scoring, no database. The repo root is the frontend root (`src/`, `public/`, `index.html`, ...).
The backend repo is a separate project; this app consumes its `/api/v1` and its OpenAPI schema.

## Current focus

Frontend Phase 0 (foundation) and Phase 1 (dashboard shell): runnable app, design system,
login, layout, sidebar, header, theme, responsive behaviour and the dashboard overview wired to
`GET dashboard/overview`. See [plan.md](plan.md), [tasks.md](tasks.md) and
[tasks/001-foundation-and-shell.md](tasks/001-foundation-and-shell.md).

## Sources of truth

| What | Where |
|---|---|
| Requirements | The "Frontend Technical Specification" the project started from, distilled into [plan.md](plan.md), [architecture.md](architecture.md), [UI.md](UI.md) and [api-spec.md](api-spec.md) |
| API contract | The backend's live OpenAPI (`http://127.0.0.1:8000/openapi.json`) and its `api-spec.md`; [api-spec.md](api-spec.md) here maps screens to endpoints and lists gaps |
| Client data and state | [database.md](database.md) (query keys, stores, browser storage) |
| Work history and decisions | [tasks.md](tasks.md) and `.claude/tasks/NNN-*.md` |

When the spec and the backend disagree, **the backend OpenAPI wins** and the difference is
recorded in [api-spec.md](api-spec.md). When code and docs disagree, the code plus the task docs
describe what exists.

## Constraints

- **Local.** Runs on one Windows machine against `http://127.0.0.1:8000/api/v1`. No cloud
  hosting, no analytics or tracking scripts, no third-party fonts or CDNs at runtime.
- **No invented contracts.** Never assume an endpoint or response shape that the backend does
  not publish. A missing endpoint is a documented gap, not a mock.
- **No business logic.** Scores, lifecycles, validation rules that belong to the backend are not
  re-implemented; the UI renders what it returns.
- **No fake production data.** Mock data exists only in isolated development and tests, behind
  a flag that is off in production builds.
- **Privacy.** Salary and recruiter contact details are shown only inside the authenticated
  app, never logged, never put in URLs or error reports.
- **No secrets in the bundle.** Only `VITE_*` values that are safe to publish (the API base
  URL). Provider keys stay in the backend `.env`.
