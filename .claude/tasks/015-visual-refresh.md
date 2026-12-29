# Task 015: Visual refresh

## Goal
Make the dashboard look better across all pages: clean and calm (chosen by the user), covering
colours, spacing, sidebar and header, tables and forms.

## Scope
Shared styling only, so every page inherits it. No behaviour, data or API change.
Out of scope: Overview redesign, chart changes, new dependencies or fonts.

## Assumptions
Existing semantic tokens stay; components keep using them.

## Architecture decisions
- One new token, `--shadow-card`, plus larger radii in `styles/globals.css`.
- Sidebar sections come from an optional `section` on a nav item (`layouts/nav.ts`).

## Files to modify
`styles/globals.css`, `components/{common/layout-parts,ui/button,ui/form,ui/dialog,tables/DataTable,feedback/states}`,
`layouts/{Sidebar,Header,DashboardLayout,nav}`, `OverviewPage`, `LoginPage`.

## Plan and checklist
- [x] Tokens, shell and shared components
- [x] Checked in the browser with mock data: login, overview, projects, a dialog; light, dark, phone
- [x] Typecheck, lint, tests, build

## Risks
Contrast was judged by eye, not audited.

## Handover
**Summary / Architecture Notes:** as above. **Client State, API Usage, Backend Changes:** none.
**Test Results:** see the task index. **Future Work:** contrast audit; application chart labels
crowd in narrow panels.
