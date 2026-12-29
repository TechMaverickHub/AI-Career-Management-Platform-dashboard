# AI Career Management Platform Dashboard — Client Data and State

This repo has **no database**. SQLite in the backend is the only persistent source of truth for
career records, and the frontend does not keep a second one. This file takes the place of a
schema document: it records where each kind of client data lives, the query-key scheme, the
stores and what is allowed in browser storage.

## Where data lives

| Kind | Location | Lifetime |
|---|---|---|
| Career records (profile, jobs, applications, ...) | Backend; cached in React Query memory | Session, refetched by staleness |
| Auth token and expiry | Auth store, mirrored to `localStorage` (`auth`) | Until logout or 401; unusable after expiry |
| Theme (`light\|dark\|system`) | Theme store, mirrored to `localStorage` (`theme`) | Persistent |
| UI layout (sidebar collapsed) | UI store, `localStorage` (`ui.sidebarCollapsed`) | Persistent |
| Display preferences (desktop notifications today; time zone, date format, density later) | `localStorage` (`prefs`), see api-spec gaps | Persistent, non-sensitive only |
| List filters, sort, page | URL search params | The URL |
| Form drafts | React Hook Form | Component lifetime |
| Network status | Network store (not persisted) | Runtime |

**Never** stored in browser storage: salaries, recruiter names or contact details, messages,
resumes, recommendation text, assistant conversations. Anything sensitive stays in memory
(React Query cache) and goes away with the tab. Persisting the query cache (task 007) is
limited to an allow-list of non-sensitive read models and is opt-in per query.

## Query keys (`src/lib/query-keys.ts`)

One factory; every key starts with the feature, includes all parameters and uses ids only.

```ts
export const queryKeys = {
  auth:      { me: () => ["auth", "me"] },
  dashboard: { overview: () => ["dashboard", "overview"],
               activity: (p) => ["dashboard", "activity", p],
               health:   () => ["dashboard", "health"] },
  careerProfile: { detail: () => ["career-profile"], snapshots: (p) => ["career-profile", "snapshots", p] },
  optimizer: { recommendations: (p) => ["profile-optimizer", "recommendations", p],
               recommendation: (id) => ["profile-optimizer", "recommendation", id],
               updates: (p) => ["profile-optimizer", "updates", p] },
  jobs:      { list: (p) => ["jobs", "list", p], detail: (id) => ["jobs", "detail", id],
               recommendations: (p) => ["jobs", "recommendations", p] },
  applications: { list: (p) => ["applications", "list", p], detail: (id) => ["applications", "detail", id] },
  recruiters: { list: (p) => [...], detail: (id) => [...], interactions: (id, p) => [...] },
  projects:  { list: (p) => ["projects", "list", p], detail: (id) => ["projects", "detail", id] },
  questions: { list: (p) => ["questions", "list", p] },
  skills, learning, interviews, assistant, notifications, settings, sync: // same pattern
};
```

(Sketch of the shape; task 001 writes the real file and each task adds its own entries.)

### Invalidation map

| Mutation | Invalidate |
|---|---|
| Update career profile | `careerProfile.*`, `dashboard.overview` |
| Approve / reject / edit recommendation | `optimizer.*`, `dashboard.overview`, the affected skill or memory list |
| Create / edit / delete application | `applications.*`, `dashboard.overview`, the linked `jobs.detail` |
| Evaluate / explain job | `jobs.detail(id)`, `jobs.list`, `jobs.recommendations`, `dashboard.overview` |
| Add interaction / confirm action | `recruiters.interactions(id)`, `recruiters.detail(id)`, `notifications` |
| Skill create / verify | `skills.*`, `dashboard.overview`, `optimizer.recommendations` (a blocked change creates a draft) |
| Learning activity / roadmap | `learning.*`, `dashboard.overview` |
| Create / edit project, import | `projects.*` |
| Delete project | `projects.lists`, `questions.*` |
| Create / edit / delete / review question | `questions.*` |
| Mark notification read | `notifications`, `dashboard.overview` |
| Assistant chat | `assistant.conversations`, `assistant.run(id)`, `optimizer.recommendations` when `pending_approvals` is not empty |
| Logout, 401 | Clear the whole query cache |

### Stale times (defaults, tune per task)

| Data | `staleTime` |
|---|---|
| Overview, notifications, update queue | 30 s, plus refetch on window focus |
| Lists (jobs, applications, ...) | 30 s |
| Detail pages | 60 s |
| Career profile, settings | 5 min |
| Provider live status | 0 (only on demand) |

## Stores (Zustand)

| Store | State | Persist |
|---|---|---|
| `auth-store` | `token`, `expiresAt`, `user {id, username}`, `setSession`, `clear` | `localStorage` |
| `theme-store` | `mode`, `resolved`, `setMode` | `localStorage` |
| `ui-store` | `sidebarCollapsed`, `mobileNavOpen`, dialog ids | `sidebarCollapsed` only |
| `network-store` | `browserOnline`, `apiReachable` | no |
| `prefs-store` | `desktopNotifications` (opt-in browser alerts) | `localStorage` (`prefs`) |

Stores hold UI state and the session only. No server entity is copied into a store.

## Typed contracts

- `src/types/api.generated.ts` is generated from the backend OpenAPI (`npm run api:types`)
  and committed, so builds do not need the backend. Regenerate when the backend changes.
- `src/types/envelope.ts` holds `ApiSuccess<T>`, `ApiFailure`, `Paginated<T>` and `ApiError`.
- A feature's `types.ts` re-exports or narrows generated types and holds view models.

## Domain value mappings (frontend-owned, display only)

| Domain | Source values | Mapped to |
|---|---|---|
| Application status | backend enum | label, tone, icon, board column order |
| Recommendation status / update status | backend enums | the status chain in [UI.md](UI.md) |
| Match band | `strong\|suitable\|secondary` (+ `is_stretch`) | token colour and label |
| Priority | `low\|normal\|high` | badge tone |
| Notification type | three backend types | label, icon, target route |

These maps are exhaustive `Record`s so a new backend value fails type-check, not silently
renders blank.

## Environment variables

| Variable | Purpose | Example |
|---|---|---|
| `VITE_API_BASE_URL` | Backend base URL | `http://127.0.0.1:8000/api/v1` |
| `VITE_ENABLE_MOCKS` | Start MSW in dev only; ignored by production builds | `false` |

Both are public by nature. Nothing secret is ever a `VITE_*` variable.
