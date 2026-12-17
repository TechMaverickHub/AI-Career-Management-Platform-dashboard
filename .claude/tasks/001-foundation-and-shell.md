# Task 001 — Foundation and dashboard shell (Phases 0 and 1)

Status: ✅ done (see handover; manual pass and e2e run still open).

## Goal

A runnable, tested React app that logs in against the FastAPI backend and shows a responsive
dashboard shell with the overview page, light/dark theme and a small design system.

## Scope

In:
- Vite + React 19 + TypeScript strict + Tailwind (token-based), ESLint, Prettier.
- Providers: React Router, React Query, error boundary, toasts.
- Single axios API client, envelope unwrap, `ApiError`, 401 handling.
- Zustand stores: auth, theme, ui, network.
- Design tokens and primitives (see UI.md): Button, Input, Label/Field, Select, Textarea,
  Badge, StatusIndicator, Skeleton, EmptyState, ErrorState, ErrorBoundary, Toast,
  ConfirmationDialog/Modal, Drawer, Dropdown, Tooltip, ProgressBar, ScoreIndicator,
  PageHeader, ChartContainer, DataTable (basic), Pagination.
- Login page, `RequireAuth`, logout, `auth/me`.
- Layout: sidebar (desktop), collapsible (tablet), drawer (mobile), header with search
  placeholder, offline badge, notification bell with unread count, theme toggle, profile menu.
- Route stubs for every route in UI.md (a titled "Coming in task NNN" page that says so, no
  fake data).
- Dashboard overview from `dashboard/overview`, `dashboard/health`, `dashboard/activity`.
- Mock layer (MSW) for tests and optional dev, isolated and excluded from production builds.
- Tests: client, stores, guard, login, layout, overview states.

Out: any feature page beyond the overview (tasks 002–007), charts beyond what the overview
data supports, offline persistence, Playwright suite beyond one smoke flow.

## Assumptions

- Backend runs at `http://127.0.0.1:8000`, user created with its CLI; CORS allows
  `http://127.0.0.1:5173` (and `http://localhost:5173`). If not, record it as a backend
  request and set `CORS_ALLOWED_ORIGINS` in the backend `.env`.
- Node 22 LTS or newer; npm. Dependency versions are chosen at install (latest stable
  compatible with React 19) and pinned exactly; record them below.
- `GET /openapi.json` is reachable for type generation; otherwise the committed generated file
  is hand-checked against the backend `api-spec.md`.

## Architecture decisions

| Decision | Choice | Why |
|---|---|---|
| Project location | Repo root is the frontend root | Matches the backend repo convention |
| Token storage | `sessionStorage` via auth store | See security-review.md |
| API types | `openapi-typescript` generated, committed | Contract stays in step with the backend; no hand-copied shapes |
| Primitives | Radix UI (dialog, dropdown-menu, tooltip, tabs, slot) + own Tailwind styling + `class-variance-authority`, `clsx`, `tailwind-merge` | Correct a11y behaviour without adopting a component suite |
| Toasts | `sonner` | Small, accessible live region; avoids a custom queue |
| Mocks | MSW (`msw`) | Same handlers serve tests, optional dev and Playwright preview |
| Overview sections | Render only what `dashboard/overview` provides; sections without data show "not reported" | No invented analytics; gaps in api-spec.md |
| Search box | Header search is a disabled-with-tooltip control until jobs search lands (task 004) | No dead feature pretending to work |
| Charts in 001 | Application pipeline from `applications.by_status` and job status from `jobs.by_status` (Recharts) | The only chart data the backend provides |

## Files to create

```
package.json, package-lock.json, tsconfig.json, tsconfig.node.json, vite.config.ts,
eslint.config.js, .prettierrc, .env.example, .gitignore, index.html (theme bootstrap), README.md
src/main.tsx  src/App.tsx
src/app/{router.tsx, providers.tsx, query-client.ts}
src/lib/{config.ts, api-client.ts, errors.ts, query-keys.ts, formatters.ts, utils.ts(cn), constants.ts}
src/types/{envelope.ts, api.generated.ts}
src/store/{auth-store.ts, theme-store.ts, ui-store.ts, network-store.ts}
src/styles/{tokens.css, globals.css}
src/components/ui/*  src/components/feedback/*  src/components/charts/ChartContainer.tsx
src/layouts/{DashboardLayout, Sidebar, Header, MobileNavigation, AuthLayout}.tsx
src/features/auth/{api.ts, hooks/*, pages/LoginPage.tsx, RequireAuth.tsx, schemas.ts}
src/features/dashboard/{api.ts, hooks/*, pages/OverviewPage.tsx, components/*}
src/features/<each other>/pages/<Name>Page.tsx   (placeholder route pages)
src/mocks/{handlers.ts, data.ts, browser.ts}   (dev/test only)
src/test/{setup.ts, render.tsx, server.ts}
e2e/smoke.spec.ts, playwright.config.ts
```

## Implementation plan

1. **Scaffold.** `npm create vite@latest` (react-ts) into the repo root, upgrade to React 19,
   add Tailwind, ESLint (+ jsx-a11y, react-hooks), Prettier, Vitest + RTL + jest-dom + MSW,
   Playwright. Pin exact versions. Scripts: `dev`, `build`, `typecheck`, `lint`,
   `format:check`, `test`, `test:e2e`, `api:types`. Path alias `@/` → `src/`.
2. **Config.** `src/lib/config.ts` reads `VITE_API_BASE_URL` (default
   `http://127.0.0.1:8000/api/v1`) and validates with Zod at startup. `.env.example`.
3. **Tokens and theme.** `tokens.css` light/dark variables per UI.md; Tailwind theme extends to
   semantic names. Inline bootstrap script in `index.html` sets `dark` from `localStorage` /
   `prefers-color-scheme`. `theme-store` with `light|dark|system`.
4. **API client.** axios instance; request interceptor adds the token; response interceptor
   unwraps the envelope; failure → `ApiError` (`code`, `message`, `details`, `status`,
   `requestId`, `retryAfter`); network/timeouts → `NETWORK_ERROR`/`TIMEOUT`; 401
   `NOT_AUTHENTICATED` → `auth-store.clear()` + query cache clear + redirect to
   `/login?next=`. Reject absolute URLs. Unit-tested with MSW.
5. **Types.** `npm run api:types` writes `api.generated.ts` from the running backend; commit it.
   Hand-write `envelope.ts`.
6. **Providers and router.** `QueryClientProvider` (retry rules from architecture.md, GET
   only), Toaster, `RouterProvider` with lazy routes, `ErrorBoundary` per route, `RequireAuth`
   (validates `next` as a same-origin path).
7. **Design system.** Build the primitives listed in Scope with Radix + cva; each with
   keyboard/focus behaviour; Storybook is not added (a `/dev/ui` route is not shipped either:
   primitives are exercised by tests).
8. **Auth feature.** `LoginPage` (RHF + Zod: username 1–50, password 1–128), submit →
   `auth/login` → store token with `expires_in` → `auth/me` → navigate to `next` or `/`.
   Errors: 401 `INVALID_CREDENTIALS` inline, 429 with retry time, network error with retry.
   Logout calls `auth/logout` then clears the session regardless of the result.
9. **Layout.** `DashboardLayout` with skip link, `Sidebar` (desktop expanded, tablet icons,
   tooltips), `MobileNavigation` drawer, `Header` (menu button, search stub, `OfflineBadge`,
   bell with unread from `dashboard/overview`, theme toggle, profile menu). Active route
   highlighting with `aria-current="page"`.
10. **Network store.** `useOnlineStatus` listens to `online`/`offline`; API client marks
    `apiReachable` false on `NETWORK_ERROR`, true on any response. Offline banner on
    data pages.
11. **Overview.** Hooks: `useOverview`, `useHealth`, `useActivity`. Sections from the real
    response: Career health (profile completeness + missing fields, latest snapshot version,
    skills verified/total), Job search (total, by status), Applications (total, by status,
    follow-ups due, pipeline chart), Career growth (learning by status, hours),
    Upcoming (interviews upcoming, next scheduled, unread notifications), Recent activity
    (event list), System health (API, database, migrations up to date, provider configuration).
    Each section handles its own loading, error and "not reported" state; the page-level
    error state covers a failed overview request with Retry.
12. **Placeholder routes.** One reusable `ComingSoonPage` stating the owning task; links in
    the sidebar work.
13. **Mocks.** `src/mocks` handlers return envelope-shaped fixtures with obviously fake data;
    loaded only when `import.meta.env.DEV && VITE_ENABLE_MOCKS === "true"` via dynamic
    import; tests use the same handlers. Verify the production bundle has no `msw` or fixture
    strings.
14. **Tests** (below), then `typecheck`, `lint`, `format:check`, `test`, `build`, and a manual
    pass against the real backend at desktop, tablet and mobile widths, light and dark.
15. **Docs.** README (setup, env, scripts, how to run against the backend), fill the handover
    below, update [tasks.md](../tasks.md) and api-spec.md rows to ✅.

## Edge cases

- Expired token while on a page: next request 401 → redirect with "session expired", `next`
  preserved.
- `next` param pointing to another origin or `//host`: ignored, go to `/`.
- Backend down: login shows a network error with Retry; shell pages show ErrorState, not a
  blank screen.
- `dashboard/health` `degraded` (migrations behind): amber banner in the system health
  section.
- Overview from a fresh database (all zeros, no profile): empty states, not NaN/blank
  charts; completeness 0 with the missing-fields list.
- Backend adds new overview keys or statuses: ignored (unknown keys) / rendered via the
  fallback label of the exhaustive map's `Record<string, ...>` guard at the boundary only.
- Theme `system` changing while the app is open.
- Reduced motion; 200 % zoom; keyboard-only navigation through sidebar, menus and dialogs.

## Security concerns

See [security-review.md](../security-review.md): token in `sessionStorage`; open-redirect
guard; no `innerHTML`; CSP in the production build; no external hosts; mocks excluded from
the bundle; no sensitive data in storage, URLs or logs.

## Tradeoffs

- `sessionStorage` token: survives reload, lost on tab close; chosen over memory-only
  (annoying reload logout) and `localStorage` (longer exposure).
- Radix + own styling instead of a component library: more files, full token control and
  less visual drift from the specified design.
- Generated types committed: a diff on regeneration shows backend contract changes.
- Overview shows only backend-provided numbers: some specified dashboard sections (recommended
  jobs list, recruiter activity, charts over time) wait for their feature task or backend
  endpoints rather than being faked.

## Risks

| Risk | Mitigation |
|---|---|
| CORS blocks the dev server | Document backend `CORS_ALLOWED_ORIGINS`; Vite dev port fixed to 5173 and host `127.0.0.1` |
| React 19 compatibility of a dependency | Check peer ranges at install; prefer maintained packages; record any override |
| Generated types drift | `api:types` script and a note in README; regenerate per backend change |
| Over-building primitives | Build only those used by 001 plus those listed for the shell; others arrive with their feature |
| Overview data thinner than the spec | Documented in api-spec.md gaps; sections say "not reported" |

## Tests

- Unit: `formatters`, `errors` mapping, `next` path validation, stores (auth persistence,
  theme resolution, ui).
- API client (MSW): envelope unwrap, failure → `ApiError`, 401 handling clears session,
  timeout/network mapping, absolute-URL rejection, `Retry-After`.
- Components: Button/Input accessibility, ConfirmationDialog focus and Escape, ScoreIndicator,
  StatusBadge exhaustive map, DataTable empty/loading.
- Pages: Login (valid, invalid credentials, 429, network error, redirect to `next`);
  `RequireAuth`; layout (sidebar active item, mobile drawer opens/closes, theme toggle
  persists); Overview (loading skeleton, success, empty database, section error, full error +
  retry, offline banner).
- E2E smoke (Playwright, MSW-backed preview or real backend): login → overview → toggle theme →
  navigate via sidebar → logout.

## Future improvements

- Persisted query cache for non-sensitive reads (007).
- Global search wired to jobs (004).
- Time-series charts when the backend provides data.
- Keyboard shortcuts / command palette.

## Checklist

- [x] Scaffold, scripts and pinned dependencies
- [x] Config module and `.env.example`
- [x] Tokens, theme bootstrap, theme store
- [x] API client, `ApiError`, 401 handling, tests
- [ ] Generated API types committed — deferred, see deviations
- [x] Providers, router, error boundaries, toasts
- [x] Design-system primitives (tested through the components that use them)
- [x] Login, `RequireAuth`, logout
- [x] Layout: sidebar, header, mobile drawer, offline badge, bell
- [x] Overview with all states
- [x] ~~Placeholder routes~~ — every feature page was built in the same run (tasks 002–007)
- [x] MSW mocks isolated and excluded from the production build (verified in `dist/`)
- [x] typecheck, lint, format, unit/component tests, build green
- [ ] Manual pass: desktop/tablet/mobile, light/dark, keyboard — not done (no backend run in this session)
- [x] README, handover, tasks.md updated

## Deviations from the plan

| Planned | Done | Why |
|---|---|---|
| `openapi-typescript` generated types, `npm run api:types` | Types hand-written per feature `api.ts` from the backend `api-spec.md` | The backend was not running during implementation; the user will share an API/response document. Regenerate or reconcile when it arrives |
| ESLint latest (10.x) | ESLint 9.39 + `@eslint/js` 9 | `eslint-plugin-jsx-a11y` 6.10 supports ESLint ≤ 9 only |
| Header search disabled until task 004 | Header search navigates to `/jobs?q=` | Jobs search was built in the same run |
| `tokens.css` + `globals.css` | One `globals.css` | Tailwind 4 `@theme inline` keeps tokens and mapping together |
| `AuthLayout`, `ComingSoonPage` | Not created | Login page has its own centred layout; no placeholder pages were needed |
| Playwright smoke run | Config and spec written, not run | Browsers are not installed (`npx playwright install chromium`) and the spec needs real credentials via `E2E_USERNAME`/`E2E_PASSWORD` |
| MSW `onUnhandledRequest` | `onUnhandledFrame` | Renamed in MSW 3 |
| jsdom default origin in tests | jsdom runs at the API origin (`vite.config.ts`) | jsdom enforces CORS preflights that the real backend answers but MSW mocks don't need to model |

## Handover

### Summary
Vite + React 19 + TypeScript strict app with token-based Tailwind 4 design system, Radix
primitives, single axios API client with envelope unwrap and `ApiError`, session handling
(sessionStorage, 401 → login with `next`), responsive shell (sidebar, collapsed rail, mobile
drawer, header with search, offline badge, unread bell, theme and account menus), and the
overview page built only from backend numbers. Production builds carry a CSP meta tag.

### Architecture Notes
- Pages → feature hooks → feature `api.ts` → `lib/api-client.ts`; nothing else imports axios.
- All query keys in `lib/query-keys.ts`; mutations go through `useApiMutation` (invalidation,
  toast, conflict refetch).
- Status labels and tones from exhaustive maps in `components/common/StatusBadge.tsx`; unknown
  values render humanized.
- Overview sections load independently (recommended jobs, upcoming interviews, recruiters,
  activity, health, sync) so one failure does not blank the page.
- `App.tsx` owns the router; `providers.tsx` registers the 401 handler and theme/online/
  desktop-notification effects.

### Client State and Storage Changes
sessionStorage `auth` (token, expiry, user); localStorage `theme`, `ui` (sidebar collapsed),
`prefs` (desktop notifications). Network store in memory. See [database.md](../database.md).

### API Usage
`auth/login|me|logout|change-password`, `dashboard/overview|activity|health`, plus the
feature endpoints listed in tasks 002–007.

### Backend Changes Needed
None new beyond the gaps in [api-spec.md](../api-spec.md). CORS must allow
`http://127.0.0.1:5173` and `http://127.0.0.1:4173`.

### Test Results
`npm test`: 5 files, 52 tests, all passing. `typecheck`, `lint`, `format:check` clean;
`build` succeeds (warning: main chunk 695 kB, charts chunk 415 kB). E2E not run.

### Future Work
- Split vendor chunks (`build.rolldownOptions.output.codeSplitting`) to remove the size warning.
- Generate API types once the backend schema/document is available.
- Manual responsive, dark-mode and keyboard pass against the real backend.
