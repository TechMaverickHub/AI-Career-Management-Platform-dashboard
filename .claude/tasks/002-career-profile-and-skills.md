# Task 002 — Career profile and skills (Phase 2)

Status: ✅ done (built in the same autonomous run as 001; plan and handover combined).

## Goal
Edit the career profile, see and compare snapshots, and manage skills with evidence and
verification requests — without the browser ever marking a skill verified by itself.

## Scope and approach
- `features/career-profile`: `ProfileForm` (RHF + Zod limits the backend also enforces),
  PUT sends the whole profile; toast reports `meta.snapshot_version`. `SnapshotHistory` lists
  snapshots and compares two side by side. Skills summary splits verified from learning.
- `features/skills`: list with search (debounced), category and verification filters in the
  URL; add/edit dialog; verify dialog submits evidence. A change the backend treats as material
  returns 409 `APPROVAL_REQUIRED`; the dialog links to the pending draft in the optimizer
  instead of claiming success.

## Edge cases
Empty profile (form empty, completeness shown by backend); 422 details mapped onto fields via
`applyServerErrors`; snapshot compare with missing fields shows "—".

## Security
No profile data in URLs; salary fields optional and never logged.

## Handover
- **Files:** `src/features/career-profile/**`, `src/features/skills/**`.
- **Client state:** query keys `careerProfile.*`, `skills.*`; no stores.
- **API usage:** `GET/PUT career-profile`, `GET career-profile/snapshots`, `GET/POST skills`,
  `PATCH skills/{id}`, `POST skills/{id}/verify`.
- **Backend changes needed:** none.
- **Tests:** covered by route render test (`/skills`) and `applyServerErrors`/formatter unit tests.
- **Future work:** dedicated form tests for profile validation and the approval-required path.
