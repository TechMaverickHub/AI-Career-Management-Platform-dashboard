# AI Career Management Platform Dashboard — UI

Design system, layout, routes and page-state rules. Every screen follows this file.

## Design direction

A modern, professional SaaS dashboard: Linear/Notion-like, dense but readable. Neutral
background, subtle 1 px borders, minimal shadow, restrained accent colour, no decorative
gradients, no oversized headings, no motion that is not a state change. Information density
over ornament; few cards, many well-set tables.

## Design tokens

Defined as CSS variables in `src/styles/tokens.css` for `:root` (light) and `.dark`, mapped to
Tailwind names. Components use only these names.

| Token | Use |
|---|---|
| `background`, `surface`, `surface-muted` | Page, panels/cards, table header/hover |
| `border`, `border-strong` | Dividers, inputs |
| `foreground`, `muted-foreground` | Text, secondary text |
| `accent`, `accent-foreground` | Primary actions, active nav, focus ring |
| `success`, `warning`, `danger`, `info` (+ `-muted` backgrounds) | Status badges, alerts |
| `ring` | Focus outline |
| Score scale `score-strong`, `score-suitable`, `score-secondary` | Match bands (≥ 80, 60–79, < 60 as returned by the backend `band`) |

Contrast: text ≥ 4.5:1, UI boundaries ≥ 3:1 in both themes (checked when tokens are set).
Typography: system UI font stack (no web-font download), base 14 px, scale 12/14/16/20/24;
page title 20–24 px semibold. Radius 6 px (controls) / 8 px (panels). Spacing on a 4 px grid.

## Theme

`light | dark | system`, manual toggle in the header, persisted in `localStorage`
(`theme`), applied by the `dark` class on `<html>` before first paint. `system` follows
`prefers-color-scheme`.

## Layout

```text
┌──────────────────────────────────────────────────────────┐
│ Header: Search | Offline badge | Notifications | Theme | Profile │
├──────────────┬───────────────────────────────────────────┤
│ Sidebar      │ Page title        [context / actions]     │
│ Overview     │ ─────────────────────────────────────────│
│ Profile      │ Main content: tables / charts / forms     │
│ Optimizer    │                                           │
│ Jobs ...     │                                           │
└──────────────┴───────────────────────────────────────────┘
```

| Viewport | Behaviour |
|---|---|
| Desktop (≥ 1024 px) | Persistent sidebar (240 px), full layout, up to 12 columns |
| Tablet (640–1023 px) | Sidebar collapsed to icons, expandable; two-column grids |
| Mobile (< 640 px) | Drawer navigation from a menu button, stacked sections, tables become card lists, compact charts, 40 px+ touch targets, simplified forms |

One responsive app; no separate mobile build. A skip link to `main` is first in tab order.

## Navigation and routes

Sidebar order: Overview, Career profile, Profile optimizer, Jobs, Applications, Recruiters,
Skills, Learning, Interviews, AI assistant, Notifications, Settings.

| Route | Page | Backend module |
|---|---|---|
| `/login` | Login (public) | `auth` |
| `/` | Dashboard overview | `dashboard` |
| `/career-profile` | Career profile | `career-profile` |
| `/profile-optimizer` | Naukri profile optimizer | `profile-optimizer` |
| `/jobs`, `/jobs/:id` | Job discovery, job details | `jobs` |
| `/applications`, `/applications/:id` | Pipeline (table + board), details | `applications` |
| `/recruiters` | Recruiter CRM (detail as drawer/route `/recruiters/:id`) | `recruiters` |
| `/skills` | Skills inventory | `skills` |
| `/learning` | Learning roadmap and activities | `learning` |
| `/interviews` | Interview preparation (detail `/interviews/:id`) | `interviews` |
| `/assistant` | AI career assistant | `assistant` |
| `/notifications` | Notification centre | `notifications` |
| `/settings` | Settings | `settings`, `sync`, `telegram` |
| `*` | Not found | |

Protected routes redirect to `/login?next=`. List filters, sort and page live in the URL.

## Shared components (`src/components/ui` and siblings)

Button, Input, Select, Textarea, Checkbox/Switch, Modal (Dialog), Drawer, Dropdown menu,
Tooltip, Tabs, Badge, StatusIndicator, DataTable (+ column defs, sorting, responsive card
mode), Pagination, SearchBar, FilterPanel, ConfirmationDialog, EmptyState, Skeleton,
ErrorBoundary, ErrorState (with retry), Toast, ScoreIndicator, ProgressBar, ChartContainer,
PageHeader, OfflineBadge. Built on Radix primitives for dialogs, menus, tooltips and tabs.
All keyboard accessible with visible focus.

## Page states (every data-driven page)

| State | Rule |
|---|---|
| Loading | Skeleton matching the final layout; never a blank screen or a lone spinner |
| Empty | Say why there is no data and offer the next action (e.g. "No jobs yet — import a job description") |
| Error | Human message from the `ApiError` code, the request id in details, a Retry button |
| Offline | Cached data stays visible with an "Offline — showing saved data" banner; write actions disabled with a reason |
| Unauthorized | Redirect to login with "Your session expired" |
| Partial | A section failing does not blank the page; that section shows its own ErrorState |

## Status display

Statuses are rendered by `StatusBadge` from an exhaustive map per domain (label, tone, icon).
Colour is never the only signal: text and icon are always shown.

**Profile update chain** (the UI must keep these distinct; names are the backend values):

| Step | Backend status | Label |
|---|---|---|
| Suggested | recommendation `pending` | Pending approval |
| Approved | recommendation `approved`; update `approved` | Approved, waiting |
| Queued | update `queued` | Queued for the helper |
| Revalidating | update `local_revalidation` | Helper checking |
| Filled in browser | update `ready_for_review` | Filled in browser — review and Save on Naukri |
| Saved by user | update `user_saved` | Saved by you, awaiting verification |
| Verified | update `verified` | Verified |
| Needs you | update `manual_action_required` | Action required |
| Ended | `rejected`, `stale`, `expired`, `failed`, `superseded` | each its own label |

Never show "Done" until `verified`. "Approved" is not "applied".

**Applications** use the backend lifecycle (`planned`, `applied`, `screening`, `interview`,
`offer`, `accepted`, `rejected`, `withdrawn`); the board columns are these statuses, and a
move offers only `allowed_statuses`. The specification's finer stages (recruiter contacted,
technical/final interview) have no backend status; they are not invented (see
[api-spec.md](api-spec.md)).

**Match score:** `ScoreIndicator` shows `overall_score`, `band`, and a `stretch` label as
returned; the breakdown lists the six factors and `uncertainty` reasons. No client scoring.

## Approvals and destructive actions

Approve, reject, delete, verify and any recruiter/application state change that cannot be
undone open a `ConfirmationDialog` stating the exact effect ("Approving queues this headline
for your Naukri profile. Nothing is saved until you click Save on Naukri."). The primary
button names the action. After confirm the UI shows the backend's returned status, not an
assumed one. Before/after comparison is a side-by-side (stacked on mobile) text diff.

## Charts

Recharts in `ChartContainer`: responsive, titled, legend, tooltip, empty state, text
alternative. Values only from backend responses. Categorical colours come from a fixed
validated palette (colour-blind safe) with direct labels where possible.

## Content rules

Short, direct copy. Dates relative for recent ("2 h ago") with absolute on hover; currency
`₹` with `en-IN` grouping and annual/monthly stated; AI content labelled with provider,
confidence and sources when present; no chain-of-thought.
