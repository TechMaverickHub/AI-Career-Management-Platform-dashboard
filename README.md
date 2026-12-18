# AI Career Management Platform — Dashboard

The browser front end for the local-first AI Career Management Platform. It shows the
backend's data and asks for the user's decisions; the backend (FastAPI) owns every score,
lifecycle and approval. Nothing is applied, sent or saved on Naukri from this UI without an
explicit, confirmed approval.

Stack: React 19, Vite, TypeScript (strict), Tailwind CSS 4, React Router, TanStack Query,
Zustand, React Hook Form + Zod, axios, Recharts, Radix primitives, Vitest + Testing Library +
MSW, Playwright.

## Setup

Requires Node 22+ and the backend running locally.

```powershell
npm install
```

```powershell
Copy-Item .env.example .env
```

| Variable            | Default                        | Purpose                                                           |
| ------------------- | ------------------------------ | ----------------------------------------------------------------- |
| `VITE_API_BASE_URL` | `http://127.0.0.1:8000/api/v1` | Backend API base URL                                              |
| `VITE_ENABLE_MOCKS` | `false`                        | Development only: serve fake data from MSW instead of the backend |

The backend's `CORS_ALLOWED_ORIGINS` must include `http://localhost:5173` (dev, allowed by
default) and `http://localhost:4173` (preview, add it). Use `localhost`, not `127.0.0.1`: they
are different origins. To use mocks, run `npx msw init public` once, then set
`VITE_ENABLE_MOCKS=true`; mocks never load in a production build.

## Scripts

| Command                           | What it does                                                                                                   |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `npm run dev`                     | Dev server on http://localhost:5173                                                                            |
| `npm run build`                   | Type-check and production build (adds a Content-Security-Policy)                                               |
| `npm run preview`                 | Serve the build on http://localhost:4173                                                                       |
| `npm run typecheck`               | TypeScript check                                                                                               |
| `npm run lint`                    | ESLint (TypeScript, React hooks, accessibility)                                                                |
| `npm run format` / `format:check` | Prettier                                                                                                       |
| `npm test`                        | Unit and component tests (MSW, no network)                                                                     |
| `npm run test:e2e`                | Playwright against the dev server; needs `npx playwright install chromium` and `E2E_USERNAME` / `E2E_PASSWORD` |

## Layout

```
src/
  app/          router, providers, query client
  layouts/      dashboard shell: sidebar, header, mobile navigation
  components/   shared UI (ui/, feedback/, common/, tables/, charts/, forms/)
  features/     one folder per feature: api.ts, hooks.ts, components/, pages/
  lib/          API client, errors, formatters, query keys, constants
  store/        Zustand UI-only stores (auth session, theme, layout, network, prefs)
  mocks/        MSW handlers and fake fixtures (tests and optional dev mocks)
  test/         test setup and helpers
```

Project rules, architecture, API mapping and task history are in [.claude/](.claude/).
