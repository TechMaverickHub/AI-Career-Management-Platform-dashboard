# 014 — Naukri helper guide on the update queue

## Goal
Tell the user how to apply a queued update with the Windows helper (backend task 030).

## Scope
Queue panel: the run command for this API while work is waiting; "Copy text" on each item.
The dashboard cannot start the helper (a web page cannot run local programs).

## Approach, edge cases, security, tradeoffs
The API origin comes from `VITE_API_BASE_URL`. Guide hidden when nothing on the page is
waiting (a status filter or later page decides that). No credentials are shown or copied.

## Files
`UpdateQueue.tsx`, `HelperGuide.tsx`, `CopyButton.tsx`, `RecommendationCard.tsx` (approval
wording), `optimizer.test.tsx`.

## Checklist
- [x] Failing tests
- [x] Implement
- [x] Typecheck, lint, format, tests, build

## Handover
- Client state / storage: none. API usage: unchanged. Backend changes needed: the helper
  (backend `task/030-naukri-helper`) must be merged or checked out to run the command.
