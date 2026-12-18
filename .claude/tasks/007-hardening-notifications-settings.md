# Task 007 — Notifications, settings, sync and hardening (Phase 7)

Status: ✅ done, except the manual accessibility/responsive audit and the e2e run.

## Goal
Notification centre, settings (theme, desktop alerts, password, LLM providers, Telegram,
GitHub sync), offline behaviour and a test/CI baseline.

## Approach
- Notifications: filters (read, category, priority) in the URL, mark read / mark all; links to
  the related application, interview or optimizer. Optional desktop notifications (prefs store,
  asked permission only on opt-in) announce only items that arrive after start-up.
- Settings tabs: General (theme, desktop alerts, change password → signs out everywhere, system
  health), Career preferences (link to profile), Notifications (Telegram status, send digest,
  poll commands), AI configuration (primary/fallback provider and models; API key shown only as
  "set/not set"; live provider check on demand), Synchronisation (status, push, pull decisions,
  conflict resolution with a confirmation naming the effect).
- Offline: banner + header badge; writes disabled while offline; queries keep cached data
  (`networkMode: offlineFirst`).
- Production CSP via a build-only Vite plugin; MSW loads only in dev with `VITE_ENABLE_MOCKS`.
- Playwright config (desktop + mobile) and a smoke spec gated on `E2E_USERNAME`/`E2E_PASSWORD`.

## Handover
- **Files:** `src/features/notifications/**`, `src/features/settings/**`, `src/features/sync/**`,
  `src/store/prefs-store.ts`, `vite.config.ts`, `playwright.config.ts`, `e2e/smoke.spec.ts`.
- **Client state:** `notifications.*`, `settings.*`, `sync.*` keys; localStorage `prefs`.
- **API usage:** `GET notifications`, `PATCH notifications/{id}/read`, `POST notifications/read-all`,
  `GET/PATCH settings`, `GET settings/providers`, `GET telegram/status`, `POST telegram/deliver|poll`,
  `GET sync/status|queue`, `POST sync/github/push|pull`, `POST sync/resolve-conflict`,
  `POST auth/change-password`.
- **Backend changes needed:** helper and backup status for system health; more notification
  types (api-spec gaps).
- **Tests:** offline banner, session expiry, error + retry, not-found, notifications page render.
- **Open:** manual keyboard/screen-reader/responsive audit; `npx playwright install chromium`
  then `npm run test:e2e` with credentials.
