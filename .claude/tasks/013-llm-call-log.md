# 013 — AI call log screen

## Goal
See each AI request, reply and error on the dashboard to debug failures (backend task 029).

## Scope
A panel in Settings > AI configuration: on/off switch, list, detail drawer, clear.

## Assumptions
Backend with `dashboard/llm-calls` is deployed.

## Architecture decisions
No new route: the log sits beside the model settings it helps debug. No polling; the list is
read when shown and on Refresh.

## Files modified
- `src/features/settings/{api,hooks}.ts`, `components/CallLogPanel.tsx`, `AiSettings.tsx`
- `src/lib/query-keys.ts`, `src/mocks/{data,handlers}.ts`, `src/types/api.generated.ts`
- `src/features/settings/call-log.test.tsx`

## Plan and checklist
- [x] Regenerate API types
- [x] Panel, drawer, clear
- [x] Tests, typecheck, lint, browser check

## Risks
Logged text is shown as plain text only (never rendered as HTML).

## Future improvements
Link to the log from AI error messages.

## Handover
- Summary: as above. Client state: query keys `settings.calls`, `settings.call`.
- API usage: `GET/DELETE /dashboard/llm-calls`, `GET /dashboard/llm-calls/{id}`,
  `PATCH /settings {call_log_enabled}`.
- Backend changes needed: none beyond task 029.
- Test results: 75 passed with `--maxWorkers=2` (at default parallelism some tests timed out).
