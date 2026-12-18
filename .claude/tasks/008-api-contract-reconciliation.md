# Task 008 — Reconcile the frontend with the backend OpenAPI contract

Status: ✅ done.

## Goal
Every request and response type the dashboard uses comes from the running backend's OpenAPI
schema, so a backend contract change fails `npm run typecheck` instead of failing at runtime.

## Scope
In: generate `src/types/api.generated.ts`; derive each feature's request/response types from
it; fix every mismatch the compiler or the schema shows (fields, nullability, query params,
bodies, status codes); update MSW fixtures to the real shapes; `api:types` script.
Out: new features, UI redesign, backend changes (gaps are recorded below).

## Assumptions
- Backend at `http://127.0.0.1:8000`, schema at `/openapi.json` (version 0.1.0, 78 paths).
- `openapi-typescript` 7.13 needs TypeScript 5 as a peer; the project uses TypeScript 6, so it
  runs through `npx` in its own cache and is not a project dependency.

## Architecture decisions
| Decision | Choice | Why |
|---|---|---|
| Source of truth | `src/types/api.generated.ts`, committed | Drift shows as a compile error and a diff on regeneration |
| Feature types | Aliases of generated schemas via `src/types/api.ts` (`Schema<"X">`) | No hand-copied shapes |
| Backend `string` enums | Narrowed per field with `Narrow<T, {...}>` to the enums in `lib/constants.ts` | The schema types several status fields as plain `string`; the UI's exhaustive status maps need the documented values. Unknown values still render via the badge fallback |
| Generator dependency | `npx openapi-typescript@7.13.0` in the `api:types` script | Avoids a TypeScript 5 peer conflict in the project |

## Plan
1. Generate types; add `api:types` script and `src/types/api.ts` helpers.
2. Per feature `api.ts`: replace interfaces with schema aliases; check query params and bodies
   against the operation; fix callers the compiler flags.
3. Update `src/mocks/data.ts` so fixtures type-check against the generated schemas.
4. Run typecheck, lint, format, tests, build.

## Edge cases
- Fields the UI treated as nullable that the backend guarantees (and the reverse).
- `supporting_evidence` and other `Record<string, unknown>` payloads: render defensively.
- Endpoints with no documented response schema.

## Risks
Narrowing a backend `string` to a union could hide a new backend value at compile time; the
runtime fallback in `StatusBadge` keeps it readable, and each narrowed field is listed here.

## Checklist
- [x] Generated types and `api:types` script
- [x] Feature types derived from the schema
- [x] Query params and bodies checked per endpoint
- [x] Mocks match the schema
- [x] Full suite green
- [x] Handover and api-spec gaps updated

## Deviations
- `openapi-typescript` is run through `npx` (TypeScript 5 peer conflict) with
  `--default-non-nullable false`, so request fields that have a backend default stay optional.
- Not planned, but needed for the goal: the dev and preview servers moved from `127.0.0.1` to
  `localhost`, because the backend's CORS allows only `http://localhost:5173` (verified with a
  preflight). Without this every browser request from the dashboard would be blocked.
- Vitest `testTimeout` raised to 15 s: the first lazy page load timed out once under load.
- Process note: a PowerShell bulk replace damaged nine files (bad single-character
  replacements, BOMs, re-encoded non-ASCII). They were restored from the previous commit and
  the edits re-applied with an exact-match UTF-8 Node script; a scan confirmed no BOM, CRLF or
  mojibake remains.

## Handover

### Summary
The frontend's API types now come from the backend's live OpenAPI schema. Routes, query
parameters, sort values and request bodies all matched. The response-shape differences found
and fixed:

| Where | Hand-written assumption | Contract | Fix |
|---|---|---|---|
| Recommendation `supporting_evidence` | object | list of objects | `EvidenceList` renders each item's fields |
| Recommendation `confidence`, `reason`, `suggested_content`, `prompt_version`, `expires_at` | nullable | always present | types follow the contract |
| Chat `pending_approvals` | unknown objects | list of ids | type only (UI shows the count) |
| Run audit `sources`, `metadata` | nullable | always present | fixture corrected |
| Collection run `feed_results`, sync `conflict_data` | fixed shapes | open objects | read with `readString`/`readNumber` |
| Settings `llm.models`, `primary_provider` | fixed keys / enum | open map / string | form falls back safely |
| Job import `employment_type` | any string | enum | form schema restricted to the enum |
| Roadmap `estimated_hours`, prep `tips` | nullable | always present | types follow the contract |
| Dashboard overview sections | optional | all present | types follow the contract |

Runtime checks against the running backend: the 401 envelope matches `ApiError` mapping; CORS
blocks `127.0.0.1` origins and port 4173 (see Backend Changes Needed).

### Architecture Notes
`src/types/api.generated.ts` (generated, committed, excluded from ESLint/Prettier) →
`src/types/api.ts` (`Schema<>`, `Narrow<>`) → feature `api.ts` aliases. Mock fixtures are typed
against the same schemas, so mocks cannot drift from the contract.

Narrowed fields (backend `string` → UI enum): application/job/update/recommendation/learning/
memory/run/sync statuses; recommendation `section`; update `section`; job `salary_type`; feed
`provider` and `last_status`; collection-run `status`; interview and interaction types;
interaction `confirmation_status`; notification type/priority/channel; skill proficiency and
verification; memory `kind`; message `role`. Unknown values still render via the status-badge
fallback.

### Client State and Storage Changes
None.

### API Usage
Unchanged set of endpoints (see api-spec.md); all now typed from the schema.

### Backend Changes Needed
See api-spec.md "Backend requests to raise" item 7: allow `http://localhost:4173` in CORS,
expose `Retry-After`, document the `jobs/import` response, and type string enums in the schema.

### Test Results
`npm run typecheck`, `lint`, `format:check` clean; `npm test` 5 files / 52 tests pass;
`npm run build` succeeds. Not yet done: a signed-in run against the real backend (needs your
credentials) and the e2e smoke.

### Future Work
- Run the dashboard signed in against the backend and click through every page.
- A CI check that `npm run api:types` produces no diff.
