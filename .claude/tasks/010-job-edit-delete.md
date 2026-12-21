# Task 010 — Edit and delete a job (frontend half of API task 024)

## Goal
From the job detail page the user can correct a job and delete one they no longer want.

## Scope
- Edit dialog (`PATCH /jobs/{id}`): title, company, description, location, listing URL,
  experience, salary, employment type, status. Sends only the changed fields.
- Delete with confirmation (`DELETE /jobs/{id}`).
- Out of scope: company website/industry, published/expires dates, bulk delete, undo.

## Assumptions
- Backend rules in api-spec (`jobs/{id}` PATCH/DELETE) are authoritative; the form only gives
  early feedback on shape and ranges the backend also checks.
- Existing scores are kept after an edit; the UI says so and the user re-scores.

## Architecture decisions
- The import dialog and the edit dialog share one form: `job-form.ts` (zod schema, value
  mapping, patch diff) and `JobFormFields.tsx` (inputs). No second copy of the rules.
- Patch = the mapped body of the edited form minus the mapped body of the original job, so
  "changed" is decided on API values (trimmed, empty → null), not on raw strings.
- `status` is only offered when the job is not `applied`, and `applied` is never an option
  (backend: set by the application; 409 otherwise).
- 409 on edit (duplicate job) is shown on the form; 409 on delete (has an application) is
  the backend message in a toast, the confirm dialog stays open.
- Query invalidation: `jobs.all` + `dashboard.all`.

## Files to modify
`src/types/api.generated.ts` (regenerated), `src/features/jobs/{api,hooks}.ts`, new
`job-form.ts`, `components/{JobFormFields,EditJobDialog}.tsx`, `ImportJobDialog.tsx`
(use the shared form), `JobDetailPage.tsx`, `src/mocks/handlers.ts`, test.

## Risks
- Regenerated types also pick up unrelated backend drift (additive; typecheck verifies).
- Stale score after edit: documented in the success toast.

## Future improvements
- Mark a score stale when the job text changed after `evaluated_at` (needs backend field).
- Edit published/expires dates and company website/industry.

## Checklist
- [x] Types regenerated  - [x] api/hooks  - [x] shared form  - [x] edit dialog
- [x] delete confirm  - [x] tests  - [x] full suite (see Test Results)

## Summary
The job detail page has Edit (shared form, partial PATCH) and Delete (confirm dialog).

## Architecture Notes
See "Architecture decisions". Deviation: the import form moved into `job-form.ts` /
`JobFormFields.tsx` so both dialogs share it; `status` joined the shared schema (edit only).

## Client State and Storage Changes
Mutations `useUpdateJob`, `useDeleteJob` invalidate `jobs.all` and `dashboard.all`. No new
keys, stores or browser storage.

## API Usage
`PATCH /jobs/{id}`, `DELETE /jobs/{id}`. Types regenerated from the API repo's schema
(`create_app().openapi()`), because the server on :8000 was another app. No contract gap.

## Backend Changes Needed
None.

## Test Results
`job-edit-delete.test.tsx`: 5 tests pass (changed-fields-only patch and score notice, null
clearing and no `applied` option, 409 duplicate on the form, delete confirm and redirect,
delete 409 keeps the job). typecheck, lint and build pass. Full suite: 61/62; "renders backend
numbers" (overview) times out at 5s on this machine and fails identically without this change.
`format:check` flags 8 files (CRLF working copy), the same 8 on a clean baseline.

## Future Work
See "Future improvements".

## Files modified
`api.ts`, `hooks.ts` (endpoints and mutations); `job-form.ts`, `JobFormFields.tsx`,
`ImportJobDialog.tsx` (shared form); `EditJobDialog.tsx`, `JobDetailPage.tsx` (UI);
`mocks/handlers.ts` (PATCH/DELETE mocks); `types/api.generated.ts` (regenerated).
