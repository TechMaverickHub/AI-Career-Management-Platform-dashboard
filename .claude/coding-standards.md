# AI Career Management Platform Dashboard — Coding Standards

Derived from [CLAUDE.md](CLAUDE.md) and [architecture.md](architecture.md). Enforced in review.

## Architecture
- **Pages** (`features/<f>/pages`) read route/search params, call feature hooks and compose
  components. They own the four page states (loading, empty, error, offline).
- **Components** render props and emit callbacks. No fetching, no API URLs, no storage access.
- **Hooks** (`features/<f>/hooks`) wrap React Query and are the only place that invalidates
  queries.
- **API functions** (`features/<f>/api.ts`) are thin, typed, one per endpoint, and use only
  `apiClient`.
- Shared helpers live in `src/lib` (pure) or `src/hooks`. Search before writing a helper;
  never create a parallel one. Promote to shared on the second real use.
- Keep components under about 150 lines, functions under about 40. Split by responsibility,
  not to hit a number.

## Design principles (pragmatic)

| Principle | How it applies here |
|---|---|
| Single responsibility | Page = composition, hook = data, component = view, `lib` = pure helper |
| Open/closed | New status, chart or table column is added via a config map (`statusMeta`, column defs), not another `if` chain |
| Dependency inversion | Components receive data and callbacks; hooks receive the API client by import but tests mock the network (MSW), so no DI container |
| Composition over inheritance | Small primitives combined; no class components except the error boundary |

Guardrails: no generic "BaseTable<T>" mega-component with 30 props; a `DataTable` takes column
definitions and rows, nothing domain-specific. No abstraction without a second use.

## TypeScript
- `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes` off unless it causes no
  friction. No `any`, no `@ts-ignore` (`@ts-expect-error` with a reason only).
- API types come from the generated OpenAPI types; do not re-declare a backend shape by hand.
  A view model that differs from the wire type is a named mapper function with a test.
- Prefer union types for statuses (`type ApplicationStatus = ...` from the schema) and an
  exhaustive `Record<Status, Meta>` so a new backend status is a compile error.
- Narrow `unknown` errors with type guards (`isApiError`).

## React
- Function components and hooks only. Hooks rules enforced by ESLint.
- Derive, don't sync: compute from props/query data during render; avoid `useEffect` for
  derived state. Effects are for subscriptions (online status, media queries) and focus.
- Keys are stable ids, never array indexes for dynamic lists.
- Memoise only after measuring. No premature `useMemo`/`useCallback`.
- Lazy-load routes; keep Recharts and heavy dependencies out of the initial chunk.

## Server state (React Query)
- Query keys from `src/lib/query-keys.ts` only; keys include every parameter that changes the
  result.
- Mutations: `onSuccess` invalidates affected keys (list + detail + `dashboard`). Optimistic
  updates only where rollback is trivially safe (read flag, rename); never for approvals,
  verification, status transitions or anything the backend may reject (409).
- Treat 409 `CONFLICT` and `APPROVAL_REQUIRED` as expected outcomes: show the backend's
  `details[0].message`, refetch current state.
- `staleTime` set per query type (profile minutes, lists seconds), not a global "never stale".

## Forms
- React Hook Form + Zod. Schemas mirror the backend limits listed in the OpenAPI/`api-spec`
  (lengths, ranges, list sizes) for early feedback; submit errors from the backend
  (`details[{field, message}]`) are mapped back onto fields with `setError`.
- Every input has a visible `<label>` (or `aria-label` for icon-only), an error message tied
  with `aria-describedby`, and the right `type`/`inputMode`/`autocomplete`.
- Disable the submit button while submitting; never double-submit. Unknown backend field names
  are never sent (backend uses `extra="forbid"`): build request bodies explicitly.

## Styling
- Tailwind with semantic token classes. No hex/rgb literals in components, no inline `style`
  for colour. Spacing from the Tailwind scale.
- Variants via a small `cva`-style helper per primitive; `cn()` for class merging.
- Mobile first: base classes are mobile, `md:`/`lg:` add layout. Touch targets at least 40 px.
- Respect `prefers-reduced-motion`; no animation that is not a state change.

## Accessibility
- Semantic elements (`button`, `a`, `nav`, `main`, `table`), one `h1` per page, ordered
  headings, landmarks for sidebar/header/main.
- Everything operable by keyboard; visible `:focus-visible` ring; dialogs trap and restore
  focus (Radix); Escape closes.
- Status is never conveyed by colour alone: badge text and icon always present.
- Async updates announced via `aria-live="polite"` (toasts, "n results").
- Charts have a text alternative (summary or table).
- `jsx-a11y` lint must pass; manual keyboard pass per task.

## Error handling
- Errors become `ApiError` at the client boundary; UI maps `code` to copy in one place
  (`lib/errors.ts`). Unknown codes show the backend message plus the request id.
- Never swallow: no empty `catch`. Mutations surface failure as a toast or inline error.
- An `ErrorBoundary` wraps each route; it never shows stack traces in production.

## Security
- No `dangerouslySetInnerHTML`; render AI/job/recruiter text as text (preserve line breaks with
  CSS `white-space: pre-wrap`).
- External URLs (job links) are validated as `http:`/`https:` and opened with
  `target="_blank" rel="noopener noreferrer"`.
- No tokens, salaries, contact details or message bodies in URLs, query keys (use ids), logs or
  thrown error messages.
- No secrets in `VITE_*`. The bundle is public by definition.
- Never construct requests to hosts other than the configured API base URL.

## API
- Do not invent endpoints or fields; check the OpenAPI schema and [api-spec.md](api-spec.md).
  A gap is documented, the dependent UI is hidden or shown as "not available yet", not mocked.
- Unknown extra fields are not sent; optional fields are omitted rather than sent as empty
  strings, unless the backend uses `null` to clear (documented per endpoint).

## Tests
- **By risk:** approval and confirmation flows, status display mapping, score display, API
  client (envelope, errors, 401), auth guard, forms and server-error mapping, query
  invalidation.
- Vitest + RTL for units and components; query by role/label, not test ids, where possible.
- MSW handlers in `src/test/handlers` mirror the backend envelope; a failing-request variant
  for each page.
- Playwright for the critical flows in the specification; runs against the real backend when
  available, otherwise MSW-backed preview.
- No live network in the default run. Snapshot tests only for small, stable output.
- Commands: `npm test`, `npm run typecheck`, `npm run lint`, `npm run format:check`.

## Dependencies
- Add with `npm install <pkg>` (exact versions pinned, `save-exact`); commit `package.json`
  and the lockfile together. Justify each package in the task doc. Prefer the platform
  (`Intl`, `fetch` features, CSS) over a package.

## Never
- ❌ Placeholder implementations or `TODO` comments. Deferred work goes into a task file.
- ❌ Ignoring existing architecture, or refactoring unrelated files.
- ❌ Changing working code unless required.
- ❌ Unnecessary packages or unused abstractions.
- ❌ Fake data in production paths; invented endpoints; recalculating backend-owned values.

## Workflow
One feature at a time. Plan in `.claude/tasks/NNN-*.md`, implement straight away (no approval
step), then update the checklist and handover sections and [tasks.md](tasks.md).

## Version control
- `main` is releasable; `dev` is the integration branch. Each task gets a short-lived branch
  off `dev` named `task/NNN-short-name`, merged back through a small, focused PR.
- One task per PR. Unrelated fixes go in their own PR or a new task file.
- Commit messages: imperative summary under ~70 chars with a type prefix (`feat:`, `fix:`,
  `refactor:`, `test:`, `docs:`, `chore:`), then a body explaining why.
- Commit `package.json` and the lockfile together.

## Refactoring
- Refactor only code touched by the current task, or as its own task. Never mix a refactor
  with a behaviour change in the same commit.
