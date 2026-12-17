# AI Career Management Platform Dashboard — Plan

Frontend only. One feature per task file; each plan is written, then implemented straight away
([CLAUDE.md](CLAUDE.md)). Order of priority: **a solid shell and API client first, then the
modules that read and edit the user's own data, then approvals, then discovery and pipelines,
and AI last.** Every phase ends with something runnable and tested.

```
P0 Foundation        Vite, React 19, TS strict, Tailwind tokens, router, React Query, Zustand,
                     API client, test harness                          <- with P1: FIRST DELIVERABLE
P1 Dashboard shell   login, auth guard, layout, sidebar, header, theme, responsive, overview
P2 Career data       career profile (+ snapshots), skills (+ evidence)
P3 Profile optimizer health, recommendations, approve/edit/reject/alternative, update queue status
P4 Job management    jobs list + filters, job details + score breakdown, applications table/board
P5 Career growth     recruiters, learning, interviews + preparation
P6 AI assistant      chat, runs, sources, memory approvals
P7 Hardening         offline, notifications centre, settings, a11y, responsive audit, e2e
```

Phase numbering follows the specification. Phases map to tasks in [tasks.md](tasks.md).

## Milestone deliverables

| Phase | Deliverable |
|---|---|
| P0 | `npm run dev` serves the app; typecheck, lint, tests pass; API client, query client, stores, tokens in place |
| P1 | Log in against the backend, see the responsive shell, switch theme, see the overview from `dashboard/overview` |
| P2 | Edit the career profile with validation; browse snapshots; manage skills and evidence |
| P3 | Review, edit, approve and reject recommendations; see the true queue state of each update |
| P4 | Search and filter jobs; see score breakdown; track applications in table and board |
| P5 | Recruiters with interactions and extracted actions; learning roadmap and activities; interviews with preparation |
| P6 | Conversational assistant with sources, run status and memory approvals |
| P7 | Offline indicator and cached reads, notification centre, settings, accessibility and e2e coverage |

## Acceptance criteria (Frontend MVP)

1. App starts locally.
2. Login works against the backend.
3. Dashboard layout is responsive.
4. Light and dark modes work and persist.
5. Career profile data loads and updates.
6. Profile recommendations can be reviewed.
7. Approval actions call backend endpoints, after confirmation.
8. Jobs can be searched and filtered.
9. Job match scores display as the backend returned them.
10. Applications can be tracked.
11. Recruiter records can be viewed and managed.
12. Skills and learning progress are visible.
13. Assistant conversations work.
14. Notifications are displayed.
15. API errors are handled consistently.
16. Offline status is visible.
17. Automated tests pass.
18. No production data is hardcoded.

## Deliberately out of scope

| Deferred | Why |
|---|---|
| Redux, GraphQL, a second state library | React Query + Zustand cover the need |
| A client-side database or custom offline sync engine | SQLite behind the API is the single source of truth |
| Re-implementing scoring, profile health or lifecycle rules | Backend owns them |
| Voice input for the assistant | Deferred by the specification |
| A separate mobile app | One responsive web app |
| Forecasting charts | Not without enough history |
| Features whose endpoints do not exist yet (exports, saved/dismissed jobs, encrypted backup, helper status, ...) | Listed as gaps in [api-spec.md](api-spec.md); built when the backend adds them |
| Exposing the dev server beyond `127.0.0.1` | The backend binds locally |

## Open decisions

| Decision | Default until decided |
|---|---|
| Token storage | `sessionStorage` (survives reload, cleared on tab close), see [security-review.md](security-review.md) |
| HTTP client | `axios` (specified); interceptors hold auth and error mapping |
| API types | Generated from the backend OpenAPI with `openapi-typescript`; envelope types hand-written |
| Mock layer | MSW, dev and test only, off in production builds |
| Kanban drag and drop | Buttons and menus first; add `@dnd-kit` only if drag is requested (task 006) |
| Exact dependency versions | Pinned at install in task 001; record them in the task doc |

## Guardrails for every task

- Pages compose; hooks fetch; API functions call the single client; components render.
- Every data-driven page has loading, empty, error, offline states.
- Every new endpoint use is checked against the OpenAPI schema and noted in [api-spec.md](api-spec.md).
- Sensitive actions are confirmed and reflect real backend status afterwards.
- Colours come from semantic tokens; light and dark both checked.
- Tests ship with the feature.
