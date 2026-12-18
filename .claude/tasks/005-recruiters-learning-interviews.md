# Task 005 — Recruiters, learning and interviews (Phase 5)

Status: ✅ done (built in the same autonomous run as 001).

## Goal
Keep recruiter contacts and interactions (with AI-extracted actions you confirm or dismiss),
follow a learning roadmap and activities, and manage interview rounds with read-only AI
preparation material.

## Approach
- Recruiters: list + drawer (contact details stay in the app), add interaction, extracted
  actions shown with their evidence quote; confirm/dismiss only — nothing is sent.
- Learning: roadmap (404 → empty state, generate/regenerate), adopt an item (1-based index),
  activities table and dialog. Completing an activity never verifies a skill.
- Interviews: list with "Upcoming" badge, detail page with preparation panel
  (404 → generate), notes/feedback/next actions form.

## Handover
- **Files:** `src/features/recruiters/**`, `src/features/learning/**`, `src/features/interviews/**`.
- **Client state:** `recruiters.*`, `learning.*`, `interviews.*` keys.
- **API usage:** recruiters CRUD + `recruiters/{id}/interactions` + interaction confirm/dismiss;
  `learning/roadmap` (GET/POST generate, adopt), `learning/activities` CRUD; interviews CRUD,
  `interviews/{id}/preparation` (GET/POST).
- **Backend changes needed:** single `GET recruiters/{id}`, preparation edit endpoint (gaps).
- **Tests:** route render tests for `/recruiters` and `/learning`.
