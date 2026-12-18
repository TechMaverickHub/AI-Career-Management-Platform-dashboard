# Task 004 — Jobs and applications (Phase 4)

Status: ✅ done (built in the same autonomous run as 001).

## Goal
Search and filter jobs, read details with the backend's score breakdown, import a job, ask for
an explanation, and track applications as a table or board using only transitions the backend
allows.

## Approach
- Jobs: tabs All / Recommended / Market insights / Feeds; filters in the URL; `ScoreBreakdown`
  renders the backend factors, matched/missing skills and uncertainty (no client scoring).
  Import dialog reports `meta.duplicate`. Feeds panel runs collection and polls the run.
- Job detail: evaluate, explain (AI, shows provenance), create application, external link via
  `safeExternalUrl` with `noopener`.
- Applications: table and board; moves come from `allowed_statuses`; detail page edits only
  dirty fields (PATCH), lists interview rounds, delete behind a confirmation.

## Handover
- **Files:** `src/features/jobs/**`, `src/features/applications/**`.
- **Client state:** `jobs.*`, `applications.*` keys; application mutations also invalidate
  jobs, interviews and dashboard.
- **API usage:** `GET jobs`, `GET jobs/recommendations`, `GET jobs/{id}`, `POST jobs/import`,
  `POST jobs/{id}/evaluate|explain`, `GET/POST/PATCH jobs/feeds…`, collection runs,
  `GET jobs/market-insights`, `GET/POST/PATCH/DELETE applications`.
- **Backend changes needed:** saved/dismissed jobs, job `source` filter (api-spec gaps).
- **Tests:** route render tests for `/jobs` and `/applications`.
- **Future work:** component tests for `ScoreBreakdown` and the board's move menu.
