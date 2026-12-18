# Task 003 — Profile optimizer and approvals (Phase 3)

Status: ✅ done (built in the same autonomous run as 001).

## Goal
Review AI suggestions with evidence and confidence, approve/reject/edit/request alternatives
behind confirmations that name the effect, and follow each Naukri update through its real
backend status — approved is never shown as done.

## Approach
- `ProfileOptimizerPage`: health panel, suggestions (section and status filters in the URL;
  explicit "all" option because the default is pending), update queue tab.
- `RecommendationCard`: before/after compare, reason, evidence, prompt version; Approve…/Reject…
  open `ConfirmDialog`; Edit (headline ≤ 250) and Request alternative only for Naukri text
  sections. A failed AI run shows its run id; the suggestion stays unchanged.
- `UpdateQueue`: `UpdateProgress` stepper (Approved → Queued → Filled in browser → Saved by you →
  Verified); user actions limited to `UPDATE_USER_ACTIONS` per status, each confirmed. Helper-
  owned queue endpoints are never called by the UI.
- `/approvals` from the spec is this page (no separate backend group) — recorded gap.

## Handover
- **Files:** `src/features/profile-optimizer/**`.
- **Client state:** `optimizer.*` keys; updates refetch every 60 s while open.
- **API usage:** `POST profile-optimizer/evaluate`, `GET recommendations`, `GET recommendations/{id}`,
  `POST recommendations/{id}/approve|reject|edit|alternative`, `GET updates`,
  `POST updates/{id}/saved|retry|cancel`.
- **Backend changes needed:** none (separate approvals listing would be nice; see api-spec gaps).
- **Tests:** `optimizer.test.tsx` — approve needs confirmation naming the Naukri effect; cancel
  makes no call; decided suggestions lose actions; progress marks approved as first step only.
  `StatusBadge.test.tsx` — no update label calls "approved" done.
