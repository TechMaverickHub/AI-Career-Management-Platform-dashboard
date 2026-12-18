# AI Career Management Platform Dashboard — Architecture

## Stack

| Concern | Choice | Why |
|---|---|---|
| Framework | React 19 | Specified |
| Build | Vite | Fast dev server, static build, env handling |
| Language | TypeScript, `strict` | Typed contracts against the OpenAPI schema |
| Styling | Tailwind CSS with CSS-variable design tokens | Utility styling; semantic tokens give light/dark without per-component colours |
| Routing | React Router (data router, lazy routes) | Protected routes, nested layouts |
| Server state | TanStack React Query | Caching, invalidation, retry, offline-aware reads |
| UI state | Zustand (small stores) | Sidebar, theme, modals, network state; no server data |
| Forms / validation | React Hook Form + Zod (`@hookform/resolvers`) | Typed forms, early feedback |
| HTTP | axios, one instance in `src/lib/api-client.ts` | Interceptors for auth, envelope parsing, error mapping, cancellation |
| API types | `openapi-typescript` from the backend `/openapi.json` | Generated types stay in step with the backend; envelope types hand-written |
| Charts | Recharts | Specified |
| Icons / dates | lucide-react, date-fns | Specified |
| Accessibility primitives | Radix UI primitives (Dialog, Dropdown, Tooltip, Tabs) | Focus trapping and keyboard behaviour done correctly; styled with Tailwind |
| Tests | Vitest, React Testing Library, MSW, Playwright | Specified; MSW mocks at the network boundary |
| Lint / format | ESLint (typescript-eslint, react-hooks, jsx-a11y), Prettier | |

New dependencies need a one-line reason in the task doc that adds them. No Redux, CSS-in-JS,
component-suite framework (MUI, Ant) or client-side database without a demonstrated need.
Versions are pinned at install in task 001.

## Layering

```
Route / Page   (features/<f>/pages)        -> composes components, reads params, owns page states
Component      (features/<f>/components)   -> renders props; no fetching, no API URLs
Hook           (features/<f>/hooks)        -> React Query queries/mutations, invalidation
API function   (features/<f>/api.ts)       -> one function per endpoint, typed, calls apiClient
API client     (src/lib/api-client.ts)     -> base URL, token, envelope unwrap, error mapping
Schema         (features/<f>/schemas.ts)   -> Zod for forms; types for requests
Shared UI      (src/components/ui)         -> design-system primitives, no domain knowledge
```

- Pages never call axios. Hooks never render. Components never import `api.ts`.
- A feature may import `components/ui`, `lib`, `hooks` and its own files. A feature importing
  another feature's internals is a smell: promote the shared piece or go through that feature's
  `index.ts`.
- Query keys come from one factory (`src/lib/query-keys.ts`), see [database.md](database.md).
- Mutations invalidate the keys they affect in the hook, not in the component.

```mermaid
flowchart TB
    PAGE["Page"] --> COMP["Components"]
    PAGE --> HOOK["Feature hooks (React Query)"]
    HOOK --> API["Feature api.ts"]
    API --> CLIENT["apiClient (axios)"]
    CLIENT --> BE[("FastAPI /api/v1")]
    PAGE --> UISTORE["Zustand UI stores"]
    COMP --> UI["components/ui (tokens)"]
```

## Repository layout

The repo root is the frontend root. Modules are created when their task begins, not up front.

```
src/
  main.tsx  App.tsx
  app/                router.tsx, providers.tsx, query-client.ts
  layouts/            DashboardLayout, Sidebar, Header, MobileNavigation, AuthLayout
  components/         ui/ charts/ tables/ forms/ feedback/ common/
  features/           auth/ dashboard/ career-profile/ profile-optimizer/ jobs/ applications/
                      recruiters/ skills/ learning/ interviews/ assistant/ notifications/
                      approvals/ settings/
  hooks/              cross-feature hooks (useOnlineStatus, useDebouncedValue)
  lib/                api-client.ts query-keys.ts formatters.ts validators.ts constants.ts errors.ts
  store/              ui-store.ts theme-store.ts network-store.ts
  types/              api.generated.ts (generated), envelope.ts
  styles/             tokens.css, globals
  test/               setup.ts, msw handlers, render helpers
  mocks/              dev-only mock data (never imported by production code paths)
public/  index.html  vite.config.ts  tsconfig.json  .env.example  README.md
e2e/                  Playwright specs
```

Each feature holds `pages/`, `components/`, `hooks/`, `api.ts`, `types.ts`, `schemas.ts`
(only the parts it needs). There is no catch-all `common` business folder: `components/common`
is for small, domain-free helpers only.

## API client and contracts

- One axios instance, `baseURL = import.meta.env.VITE_API_BASE_URL` (default
  `http://127.0.0.1:8000/api/v1`), timeout 30 s, JSON.
- Request interceptor adds `Authorization: Bearer <token>` from the auth store.
- Response layer unwraps `{success, data, message, meta}` to `{data, meta}`. A failure
  envelope becomes an `ApiError {code, message, details, status, requestId}`; network and
  timeout failures become `ApiError` with `code: NETWORK_ERROR | TIMEOUT`. Components branch on
  `code`, never on `message`.
- A 401 `NOT_AUTHENTICATED` clears the session and redirects to `/login` with a "session
  expired" notice. 401 `INVALID_CREDENTIALS` stays on the form.
- 429 `RATE_LIMITED`: show `Retry-After`. 503 `PROVIDER_UNAVAILABLE`/`PROVIDER_QUOTA_EXCEEDED`:
  show the provider message and the `run_id` detail.
- Retry: React Query retries GET on network/5xx up to 2 times with backoff; never retries
  mutations or 4xx.
- Cancellation: query functions pass React Query's `signal` to axios.
- `X-Request-ID` from the response is kept on `ApiError` and shown in error details to help
  match backend logs.

## Auth and routing

- `/login` is public. Everything else sits under a `RequireAuth` route guard that checks the
  auth store; no token → `/login?next=<path>`.
- Token (60 min, no refresh endpoint) lives in the auth store, mirrored to `sessionStorage`.
  On expiry the next 401 ends the session. The UI shows time-to-expiry only if useful.
- Routes are lazy-loaded per feature. Route list: [UI.md](UI.md).

## State

- **Server state:** React Query (profile, dashboard, jobs, applications, ...).
- **UI state:** Zustand: sidebar (collapsed/mobile drawer open), theme (`light|dark|system`,
  persisted), modal/dialog state where a dialog is opened from distant places, network status.
- Filters and pagination for list pages live in the **URL search params**, so lists are
  shareable, reload-safe and back-button friendly; not in Zustand.
- Forms keep draft state in React Hook Form; they do not mirror it into a store.

## Offline model

- `navigator.onLine` and `online`/`offline` events feed `network-store`; the header shows an
  offline badge. A failing request also marks the API unreachable (distinct from browser
  offline).
- React Query `networkMode: "offlineFirst"` for reads, with in-memory cache for the session.
  Persisting the query cache is deferred to task 007 and only for non-sensitive read models.
- Mutations are disabled (with explanation) while offline unless the backend publishes an
  offline-queue API (it does not today; see [api-spec.md](api-spec.md)). The UI never says a
  change is "saved" until the backend confirmed it.
- No second persistent database for career records.

## Theming and design tokens

Colours, radii, spacing and typography are CSS variables in `src/styles/tokens.css`
(`:root` and `.dark`), exposed to Tailwind as semantic names (`bg-surface`, `text-muted`,
`border-subtle`, `accent`, `success`, `warning`, `danger`). Components use semantic classes only.
The `dark` class is set on `<html>` before first paint (inline script in `index.html`) to avoid
flash. Details: [UI.md](UI.md).

## Charts

Recharts inside a `ChartContainer` that provides responsive sizing, title, legend, empty
state and an accessible text summary or data table fallback. Chart inputs are backend
responses only; the component maps fields, it does not compute analytics.

## Security model (frontend)

Summarised here, detailed in [security-review.md](security-review.md): token in
`sessionStorage`; no `dangerouslySetInnerHTML` (AI and job text rendered as text); external
links open with `rel="noopener noreferrer"` and only for http/https; no secrets in the bundle;
no sensitive values in URLs, logs or query keys beyond ids; strict CSP in production builds.

## Observability

No analytics or remote error reporting. An `ErrorBoundary` per route shows a safe message and
the request id when available; details go to `console.error` in development only.

## Cross-cutting conventions

- **Config:** `import.meta.env` read in one module (`src/lib/config.ts`) with a Zod check at
  startup; `.env.example` lists every variable with a dummy value.
- **Pagination:** `page`/`page_size` (max 100) from URL params; totals from `meta`.
- **Dates:** the API sends ISO UTC; formatters in `src/lib/formatters.ts` (date-fns) render in
  the user's time zone. Date-only fields (`next_follow_up`) are formatted without time-zone
  shifting.
- **Currency:** salaries are whole rupees per year (`₹`), formatted with `Intl.NumberFormat`
  (`en-IN`); `salary_type` decides annual/monthly wording.
- **Ids:** UUID strings, opaque.
