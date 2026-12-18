# Plan & Implement Workflow

## Before Starting Any Work

Always plan first, in the task file (do not use the interactive Plan Mode: it waits for an
approval this project does not require).

1. Understand the requested feature.
2. Break the work into the smallest possible MVP.
3. Think through the component, data and state design before writing code.
4. Check the backend OpenAPI schema and [api-spec.md](api-spec.md) for the endpoints the
   feature needs. Record any gap before coding.
5. Prefer official documentation over blogs.
6. Avoid over-engineering. Build the simplest solution that satisfies the requirements.

---

## Planning

For every non-trivial task, create a task file in `.claude/tasks/` with sequential numbering,
for example `.claude/tasks/001-foundation-and-shell.md`.

Each task document includes: Goal, Scope, Assumptions, Architecture decisions, Files to modify,
Step-by-step implementation plan, Risks, Future improvements, Checklist.

Once the plan is written, **start implementing immediately**, in the same turn. No approval or
review step is required before, during or after implementation.

---

## During Implementation

After completing each task:

- Update the checklist.
- Record implementation decisions and any deviations from the plan.
- List all modified files and why.

If new work is discovered: if it is needed to meet the task's goal, do it and record it as a
deviation; otherwise add it to "Future improvements" or a new row in [tasks.md](tasks.md).

---

## Handover

Every completed task document contains:

### Summary
A concise summary of what was implemented.

### Architecture Notes
Important design decisions.

### Client State and Storage Changes
New query keys, stores, browser storage, or "none" (see [database.md](database.md)).

### API Usage
Endpoints now consumed, and any backend gap or contract question found.

### Backend Changes Needed
What the backend must add or change, or "none".

### Test Results
Tests added and their result.

### Future Work
Suggested improvements.

This project should be understandable by another engineer without additional explanation.

# Implementation Rules

Implement one feature at a time. Never implement multiple unrelated features in one response.
Complete one phase before moving to the next ([plan.md](plan.md)).

**Implement every feature without asking for approval**: plan in the task file, build it, and
move straight on. Run the full test suite (typecheck, lint, format, unit/component tests,
build) **at the end** of the implementation, fix failures, and report the result.

Before writing code, the task document records the approach, edge cases, security concerns and
tradeoffs.

After writing code:

- Write the tests and run them, with type-check, lint and format.
- Fill in the checklist and handover.
- Summarise the result. Do not wait for approval before the next step of the same task.

# Code Quality Rules

- TypeScript `strict`; no `any` (use `unknown` and narrow); no non-null `!` without a comment.
- Feature-based modules: a feature owns its pages, components, hooks, API functions, types and
  schemas. Shared code goes to `src/components/ui`, `src/lib`, `src/hooks` only when used by two
  features.
- Presentation components never call the API. Pages call feature hooks; hooks call feature API
  functions; API functions call the one API client.
- Server data lives in React Query. Zustand holds UI state only. Never copy server data into
  Zustand.
- Never duplicate backend business logic (scores, lifecycles, validation of backend-owned
  rules). Zod schemas check input shape and limits that the backend also enforces, to give early
  feedback; the backend stays authoritative.
- Keep components under about 150 lines and functions under 40 where practical. Prefer
  composition. Add short comments that explain *why*, not *what*.
- Use semantic design tokens, never hard-coded colours.
- Every data-driven page implements loading (skeleton), empty, error (with retry) and offline
  states. No silent failures.
- Accessibility is part of done: semantic HTML, labels, visible focus, keyboard operation.
- Test by risk: approval flows, status display, API client and error mapping, auth guard,
  forms and validation, query invalidation.

Full details: [coding-standards.md](coding-standards.md).

# Never Do These

❌ Never generate placeholder implementations or leave TODO comments.

❌ Never invent an API endpoint or assume a response shape; use the OpenAPI schema.

❌ Never recalculate match scores, profile health or any backend-owned metric in the browser.

❌ Never hardcode production analytics, secrets, tokens or personal data.

❌ Never show an update as done because it is approved; show the backend's actual status.

❌ Never treat an AI proposal as an executed action, or auto-verify a skill, send a recruiter
message, submit an application or save on Naukri from the UI.

❌ Never put API URLs in components, or call `fetch`/axios outside the API client.

❌ Never add Redux, a second HTTP client, a CSS-in-JS library or a persistent client-side
database without a demonstrated requirement.

❌ Never ignore existing architecture, refactor unrelated files, or install unnecessary packages.

# AI Interface Rules

- Show concise, evidence-based explanations; never request or display chain-of-thought.
- Show provenance next to AI content: confidence, evidence, sources, missing information.
- A proposal is labelled as pending until the backend returns an approved/verified state.
- Approve, reject and any destructive action need a confirmation dialog that names the effect.

# Testing Rules

- Write tests alongside functionality (Vitest + React Testing Library; Playwright for flows).
- No live backend or network in the default unit/component run: mock at the API-client
  boundary with MSW or an injected client. End-to-end runs may use the real backend.
- Component changes touching approval, status or score display need a test.

## Project Context

Before starting any implementation, read:

1. .claude/PROJECT.md
2. .claude/architecture.md
3. .claude/api-spec.md
4. .claude/database.md
5. .claude/tasks.md
6. .claude/plan.md
7. .claude/coding-standards.md
8. .claude/UI.md
9. .claude/security-review.md

These files define the current project requirements. Do not assume requirements that are not
documented.

## Commands

- Install: `npm install` (commit `package-lock.json`)
- Dev server: `npm run dev` (http://localhost:5173; the backend CORS allows this origin by default, not 127.0.0.1)
- Type-check: `npm run typecheck`
- Build: `npm run build`
- Unit/component tests: `npm test`
- End-to-end tests: `npm run test:e2e`
- Lint / format check: `npm run lint` and `npm run format:check`
- Regenerate API types from the backend schema: `npm run api:types` (task 008; backend must be running)
