# AI Career Management Platform Dashboard — API Usage Index

The dashboard consumes the backend; it does not define an API. The contract is the backend's
live OpenAPI schema (`http://127.0.0.1:8000/openapi.json`, Swagger UI at `/docs`) and its own
`api-spec.md`. This file maps **screens to endpoints** and records **gaps** between the
frontend specification and what the backend publishes. Update it whenever a screen starts
using an endpoint or a gap is found or closed.

Base URL: `VITE_API_BASE_URL`, default `http://127.0.0.1:8000/api/v1`. Single user; every
endpoint except `auth/login` and `health` needs `Authorization: Bearer <token>`. Status column:
✅ consumed by a finished task, 📝 planned in the named task, ⛔ gap (backend has no endpoint).

## Envelope and conventions (from the backend)

Success `{success: true, data, message, meta}`; list `meta` is `{page, page_size, total}`.
Failure `{success: false, error: {code, message, details: [{field, message}]}}`.
Pagination `page` (from 1), `page_size` (1–100, default 20), `sort` (`field` / `-field`),
`q`, module filters. Timestamps ISO 8601 UTC, ids UUID strings. Unknown request fields are a
422 (`extra="forbid"`): bodies are built explicitly. Every response has `X-Request-ID`.

Error codes the UI handles specially: `NOT_AUTHENTICATED` (end session), `INVALID_CREDENTIALS`,
`VALIDATION_ERROR` (map `details` to fields), `NOT_FOUND`, `CONFLICT` and `APPROVAL_REQUIRED`
(show `details[0].message`, refetch), `RATE_LIMITED` (`Retry-After`),
`PROVIDER_UNAVAILABLE` / `PROVIDER_QUOTA_EXCEEDED` (message + `run_id`), `INTEGRATION_ERROR`,
`DATABASE_UNAVAILABLE`, `INTERNAL_ERROR`. Plus client-made `NETWORK_ERROR`, `TIMEOUT`.

Sensitive actions never take effect from one call: the backend creates a draft that needs an
approval. The UI reflects the returned state.

## Screen → endpoint map

### Auth, shell (task 001)
| Screen / use | Method | Path | Notes | Task |
|---|---|---|---|---|
| Login | POST | `auth/login` | `{username, password}` → `{access_token, token_type, expires_in}`; 5 failures/5 min → 429 | 001 📝 |
| Session check, profile menu | GET | `auth/me` | `{id, username}` | 001 📝 |
| Logout | POST | `auth/logout` | then clear client session | 001 📝 |
| Change password (settings) | POST | `auth/change-password` | revokes every token → force re-login | 007 |
| Overview | GET | `dashboard/overview` | see below | 001 📝 |
| Recent activity | GET | `dashboard/activity` | paginated audit events | 001 📝 |
| System health (API, DB, migrations, provider config) | GET | `dashboard/health` | `status ok\|degraded` | 001 📝 |
| Header notification badge | GET | `dashboard/overview` | `notifications.unread` | 001 📝 |
| Provider live status | GET | `settings/providers` | calls providers live; on demand only | 007 |
| Provider model list (settings, header switcher) | GET | `settings/providers/{name}/models` | 503 → type the model id instead | 011 |
| Public health ping | GET | `health` | connectivity indicator | 001 📝 |

`dashboard/overview` returns `{profile: {completeness_percent, missing_fields[],
latest_snapshot_version, updated_at}, activity: {events_last_7_days, last_login_at}, jobs:
{total, by_status}, applications: {total, by_status, follow_ups_due}, skills: {total,
verified}, learning: {by_status, hours_total}, interviews: {total, upcoming,
next_scheduled_at}, notifications: {unread}}`. The response only grows; unknown keys are
ignored, missing optional sections render "not available".

### Career data (task 002)
| Screen | Method | Path | Notes |
|---|---|---|---|
| Career profile | GET / PUT | `career-profile` | PUT is full replacement; limits: lists ≤ 20 × 100 chars, experience 0–60 (one decimal), salaries 0–100,000,000 ₹/yr, goals ≤ 2,000 |
| Import | POST | `career-profile/import` | same body as PUT |
| Snapshots, compare | GET | `career-profile/snapshots` | sanitized content, never salaries; compare is a client diff of two snapshots |
| Skills list | GET | `skills` | filters `q`, `category`, `verification_status`; sort `name`, `updated_at`, `evidence_count` |
| Add / edit skill | POST / PATCH | `skills`, `skills/{id}` | PATCH of a verified skill's `name`/`proficiency` → 409 `APPROVAL_REQUIRED` + `recommendation_id` (a pending approval draft) |
| Verify (evidence) | POST | `skills/{id}/verify` | evidence required; the UI never marks verified itself |
| Market skill gaps | GET | `skills/gaps` | listed in the backend spec as task 011, not built; use `learning/roadmap` `gaps` instead |

### Profile optimizer (task 003)
| Screen | Method | Path | Notes |
|---|---|---|---|
| Evaluate | POST | `profile-optimizer/evaluate` | `{created, superseded, unchanged, missing_profile_fields}` |
| Recommendation list / detail | GET | `profile-optimizer/recommendations`, `.../{id}` | status `pending\|approved\|rejected\|superseded\|expired`; section `key_skills\|headline\|verified_skill\|career_memory`; detail has `decisions` and `update` |
| Approve / reject / edit | POST | `.../{id}/approve`, `/reject`, `/edit` | confirm first; 409 if not pending; edit ≤ 2,000 chars (headline ≤ 250) |
| Request alternative | POST | `.../{id}/alternative` | 201; LLM; 503 keeps original pending |
| Update queue (true status) | GET | `profile-optimizer/updates`, `/updates/{id}` | the source for Approved/Queued/Filled/Saved/Verified |
| Helper-owned actions | — | `updates/next`, `start`, `filled`, `verification`, `challenge`, `fail` | **the helper calls these, not the dashboard** |
| User actions on an update | POST | `updates/{id}/saved`, `/retry`, `/cancel` | `saved` = the user clicked Save on Naukri; `retry` from `manual_action_required`/`failed`; `cancel` before saved |
| Profile health, last evaluation | GET | derived from `dashboard/overview.profile`, recommendations, snapshots | no dedicated endpoint |

The dashboard never sends content to Naukri and never clicks Save.

### Jobs and applications (task 004)
| Screen | Method | Path | Notes |
|---|---|---|---|
| Job list | GET | `jobs` | `q`, `company`, `location`, `status`, `min_score`; sort `collected_at`, `published_at`, `title`, `match_score` |
| Recommended | GET | `jobs/recommendations` | open jobs with score ≥ 60 |
| Job detail | GET | `jobs/{id}` | `sources`, `match_score`, `latest_match` |
| Import JD | POST | `jobs/import` | 201 new / 200 duplicate (`meta.duplicate`) |
| Evaluate | POST | `jobs/{id}/evaluate` | 201 new score; deterministic |
| Explain | POST | `jobs/{id}/explain` | LLM; 409 if never evaluated; 503 keeps previous |
| Feeds, refresh, runs | GET/POST/PATCH/DELETE | `jobs/feeds`, `jobs/refresh`, `jobs/collection-runs/{id}` | settings-level; `refresh` is 202 + run id, poll the run |
| Market insights | GET | `jobs/market-insights` | counts and top lists |
| Application list / create / detail / edit / delete | GET/POST/PATCH/DELETE | `applications`, `applications/{id}` | status moves limited to `allowed_statuses`; invalid → 409 |

### Growth modules (task 005)
| Screen | Method | Path | Notes |
|---|---|---|---|
| Recruiters | GET/POST/PATCH | `recruiters`, `recruiters/{id}` | contact fields stay local |
| Interactions | GET/POST | `recruiters/{id}/interactions` | `extracted_actions`, `confirmation_status` |
| Confirm / dismiss actions | POST | `.../interactions/{iid}/actions/confirm`, `/dismiss` | confirm sets `next_follow_up`; nothing contacts the recruiter |
| Learning roadmap | GET / POST | `learning/roadmap`, `learning/roadmap/generate` | generate: 201, 409 with no gaps |
| Adopt item | POST | `learning/roadmap/{roadmap_id}/items/{position}/adopt` | creates a planned activity |
| Activities | GET/POST/PATCH | `learning/activities`, `learning/activities/{id}` | `hours_spent` is the new total |
| Interviews | GET/POST/PATCH | `interviews`, `interviews/{id}` | one per round per application |
| Preparation | POST / GET | `interviews/{id}/prepare`, `interviews/{id}/preparation` | AI material is read-only from the API (see gaps: editing) |

### Assistant (task 006)
| Screen | Method | Path | Notes |
|---|---|---|---|
| Chat | POST | `assistant/chat` | `{message (1–4000), conversation_id?}` → answer, `intent`, `sources`, `pending_approvals`, `run_id`; 503 keeps the question |
| Conversations | GET | `assistant/conversations`, `.../{id}` | |
| Run progress / audit | GET | `assistant/runs/{id}` | status `running\|completed\|failed\|awaiting_approval`; audit rows are references, not text |
| Memory | GET / PATCH | `assistant/memory`, `.../{id}` | material change → 409 `APPROVAL_REQUIRED` |
| Approving memory proposals | POST | `profile-optimizer/recommendations/{id}/approve` or `/reject` | section `career_memory` |

### Notifications, settings, sync (task 007)
| Screen | Method | Path | Notes |
|---|---|---|---|
| Notification centre | GET | `notifications` | filters `read`, `priority`, `notification_type` (`follow_up_due`, `interview_upcoming`, `naukri_action_required`) |
| Mark read | PATCH / POST | `notifications/{id}/read`, `notifications/read-all` | |
| LLM settings | GET / PATCH | `settings`, `settings/providers` | keys never returned; `groq_api_key_set` boolean only |
| Telegram status | GET | `telegram/status` | read-only; configuration is `.env` |
| GitHub sync | GET / POST | `sync/status`, `sync/queue`, `sync/github/push`, `sync/github/pull`, `sync/resolve-conflict` | conflicts: `keep_local` or `keep_remote` |

### Projects and question bank (task 012)
| Screen | Method | Path | Notes |
|---|---|---|---|
| Projects | GET / POST / PATCH / DELETE | `projects`, `projects/{id}` | 409 name already used; delete keeps the questions |
| Import from resume | POST | `career-profile/resume/extract-projects` | `{filename?, markdown}`; saves nothing |
| Generate questions | POST | `projects/{id}/questions/generate` | saves nothing; 409 without description and tech stack |
| Question bank | GET / POST / PATCH / DELETE | `questions`, `questions/{id}` | filters `due`, `skill_id`, `interview_id`, `project_id`, `q`, `sort` |
| Revision, nav badge | GET / POST | `questions?due=true&page_size=1`, `questions/{id}/review` | 409 already reviewed |

## Gaps: specification vs backend

Do not work around these with invented endpoints. Hide the dependent UI or show "not available
yet", and raise with the backend.

| Specification asks for | Backend today | Frontend handling |
|---|---|---|
| `/approvals` API group | None; approvals are `profile-optimizer/recommendations` (incl. `career_memory`, `verified_skill`) and `pending_approvals` in chat | "Approvals" feature is a view over recommendations; no `/approvals` calls |
| Dashboard: profile update history, application activity over time, learning progress over time | Only counts (`by_status`, totals) and `dashboard/activity` events | Charts limited to pipeline (`by_status`), job status, skills verified/total, learning status/hours; time-series charts deferred |
| Dashboard: GitHub sync, AI provider status, Windows helper status, last backup | `dashboard/health` (DB, migrations, provider *configuration*), `sync/status`, `settings/providers` (live); no helper or backup status | Show API/DB/migrations/provider/sync; helper and backup shown as "not reported" |
| Job match distribution, strong/below-threshold counts | `jobs` list has `match_score`, `min_score`; no aggregate | Count bands from fetched pages only if clearly labelled; otherwise a backend aggregate is requested |
| Jobs: filters for experience range, salary, date posted, role, application status | Backend filters: `q`, `company`, `location`, `status`, `min_score` (+ sort) | Offer only supported filters; role via `q` |
| Jobs: save, dismiss | No such fields/endpoints; job `status` is system-driven | Not built; "Add to applications" = `POST applications` with `job_id` |
| "Request deeper analysis" | `jobs/{id}/evaluate` (re-score) and `jobs/{id}/explain` | Mapped to those two actions |
| Company credibility, company info | Company has `{id, name, website, industry}` in job payloads | Show those; credibility not exposed |
| Application stages (interested, recruiter contacted, technical/final interview) | `planned, applied, screening, interview, offer, accepted, rejected, withdrawn` | Use backend statuses; labels may be friendlier ("Planned"), no new stages |
| Application attach job, follow-up, notes, interview history | Supported (`job_id`, `next_follow_up`, `notes`; interviews by `application_id`) | As specified; match score comes from the job |
| Recruiter "current status", "commitments" | No status field; commitments = `extracted_actions` | Show interactions and extracted actions |
| Mark recruiter follow-up complete | `next_follow_up` on interactions only | Confirming an action sets it; completing = adding an interaction. A dedicated endpoint is requested if needed |
| Skills: "learning" separate from "verified"; request verification | `verification_status unverified\|verified`; verify takes evidence | Group by status; "Request verification" opens the evidence form that calls `skills/{id}/verify`, so evidence is the user's act |
| Learning: weekly priorities, milestones, resources | Roadmap items (skill, activity, reason, hours) and activities | Show these; milestones = completed activities; no resource links invented |
| Interview: edit AI-generated preparation, mock results, checklist | `prepare` stores; no edit endpoint; feedback/strengths/weaknesses/next_actions on the interview | AI prep read-only (regenerate allowed); user notes in interview fields |
| Notifications: strong job, recruiter update, learning milestone categories | Types only `follow_up_due`, `interview_upcoming`, `naukri_action_required` | Filter by those three |
| Desktop notifications | Browser feature, no backend | Browser Notification API after user permission, from polled `notifications` |
| Settings: time zone, date format, dashboard preferences | None | Client-only preferences in `localStorage` (see [database.md](database.md)) |
| Settings: career preferences | `career-profile` | Same form as the profile page |
| Settings: daily-report and immediate-alert preferences, prompt versions, agent config | None | Not shown |
| Export CSV/JSON/PDF, encrypted backup, retention | None (backup is a CLI job) | Not shown; documented as backend request |
| Offline mutation queue API | None; sync is GitHub push/pull | Writes disabled offline; see [architecture.md](architecture.md) |
| Refresh token / token renewal | None (60 min, re-login) | Session ends on 401 |

## Backend requests to raise

1. Time-series and aggregate endpoints for the dashboard charts (applications over time,
   score-band counts).
2. Helper heartbeat and last-backup status in `dashboard/health`.
3. Job `source` and date/experience/salary filters.
4. Settings preference storage (time zone, date format, report preferences) if they should
   survive a browser change.
5. Optional edit endpoint for interview preparation and a recruiter follow-up completion
   action.
6. Export endpoints and backup trigger, if the data-management screen is wanted.
7. Found in task 008 (checked against the live schema, version 0.1.0):
   - CORS allows only `http://localhost:5173`. Add `http://localhost:4173` (preview) to
     `CORS_ALLOWED_ORIGINS`; `http://127.0.0.1:*` origins are rejected (the dashboard now uses
     `localhost`).
   - Only `X-Request-ID` is in `Access-Control-Expose-Headers`; add `Retry-After` so the login
     screen can show how long a 429 lasts (it falls back to "try again later").
   - `POST /jobs/import` documents no response model and only status 200; document
     `Envelope[JobDetail]`, the 201/200 split and `meta.duplicate`.
   - Several fields are typed `string` instead of their enum (application/job/update/
     recommendation/memory/run/sync statuses, sections, kinds, priorities, notification types,
     `llm.primary_provider`); `llm.models` is an open map. Typed enums in the schema would let
     the dashboard drop its narrowing.

## Contract source (task 008)

`src/types/api.generated.ts` is generated from `/openapi.json` with `npm run api:types` and
committed. Feature `api.ts` files alias its schemas (`Schema<"X">` in `src/types/api.ts`); the
fields the backend types as plain `string` are narrowed with `Narrow<>` to the enums in
`src/lib/constants.ts`. Regenerate after every backend change; a contract change then fails
`npm run typecheck`. All 78 paths, their query parameters (including every `sort` value) and
request bodies were checked against what the dashboard sends.
