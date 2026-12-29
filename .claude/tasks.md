# AI Career Management Platform Dashboard — Task Index

Task files live in `.claude/tasks/`, numbered in sequence. Each is planned in its file and then
implemented straight away, with no approval step ([CLAUDE.md](CLAUDE.md)). Only the next task
has a written plan; later rows are the intended order and get their own task file when they
come up.

| # | Task | Features | Phase | Status |
|---|---|---|---|---|
| 001 | [Foundation and dashboard shell: Vite/React/TS/Tailwind, router, query client, stores, API client, design system, login, layout, theme, overview](tasks/001-foundation-and-shell.md) | app, layouts, components/ui, auth, dashboard | P0–P1 | ✅ 52 tests pass; build green |
| 002 | [Career profile (edit, snapshots, compare) and skills (list, add, evidence, verify request)](tasks/002-career-profile-and-skills.md) | career-profile, skills | P2 | ✅ |
| 003 | [Profile optimizer: recommendations, confirm-before-approve, edit, reject, alternative, update queue statuses, history](tasks/003-profile-optimizer.md) | profile-optimizer, approvals | P3 | ✅ approval tests pass |
| 004 | [Jobs: search, filters, details, score breakdown, import, explain; applications table and board](tasks/004-jobs-and-applications.md) | jobs, applications | P4 | ✅ |
| 005 | [Recruiters and interactions (with extracted actions), learning roadmap and activities, interviews and preparation](tasks/005-recruiters-learning-interviews.md) | recruiters, learning, interviews | P5 | ✅ |
| 006 | [AI assistant: chat, run progress, sources, memory and approval pauses](tasks/006-assistant.md) | assistant | P6 | ✅ |
| 008 | [Reconcile API types with the backend OpenAPI schema; generated types; CORS origin fix](tasks/008-api-contract-reconciliation.md) | all | — | ✅ 52 tests pass; typecheck against live schema |
| 007 | [Hardening: offline behaviour, notification centre, settings (providers, sync), accessibility, responsive audit, end-to-end suite](tasks/007-hardening-notifications-settings.md) | notifications, settings, all | P7 | ✅ except manual audit and e2e run |
| 010 | [Edit and delete a job from the job detail page (API task 024)](tasks/010-job-edit-delete.md) | jobs | P4 | ✅ 5 new tests; typecheck, lint, build green |

Status legend: 📝 plan written, 🔨 in progress, ✅ done (with test count and a one-line result).

Tasks 001–007 were built in one autonomous run; 008 aligned them with the live backend
schema. Next: a signed-in pass against the real backend, the e2e smoke, and a manual
responsive/accessibility pass.

## Backend gaps to raise

Collected from [api-spec.md](api-spec.md); each is raised with the backend before the
dependent screen is built, never worked around with invented endpoints.

- Dashboard time series (applications over time, profile update history) and system health
  extras (helper status, last backup).
- Exports (CSV/JSON/PDF), encrypted backup, retention, time zone and date-format preferences.
- Saved and dismissed jobs; separate `approvals` group (approvals live inside
  `profile-optimizer` today).
- Company information beyond `{name, website, industry}`; job `source` filter.

Task 012 ([projects and question bank](tasks/012-projects-and-question-bank.md)): ✅ done; 73 tests passed.

Task 011 ([model switching](tasks/011-model-switching.md)): ✅ done; 64 tests passed.

Task 013 ([AI call log](tasks/013-llm-call-log.md)): ✅ done; 75 tests passed.

Task 015 ([visual refresh](tasks/015-visual-refresh.md)): ✅ done; shared styling only.
