# Frontend security review

Scope: the dashboard SPA (`src/`, build config, `index.html`). Method: threat model below, then
a checklist re-run at the end of every task that adds an input, a link, a storage use or a
dependency. Status is **Planned** until a task implements and verifies the row; the
implementing task records the result here.

## Threat model (single-user, local)

| Threat | Relevance | Mitigation |
|---|---|---|
| XSS via backend-supplied text (job descriptions, AI answers, recruiter notes, imported profile) | High: the app renders untrusted text and holds a bearer token | Render as text only; no `dangerouslySetInnerHTML`, no markdown-to-HTML without a sanitiser (if markdown is added later it uses a sanitising renderer); CSP |
| Token theft | Medium: token readable by script | Short life (60 min), `localStorage` so a browser restart keeps the session (on disk until logout, 401 or the next login; rejected after expiry), not in cookies so no CSRF; XSS mitigations above |
| Malicious external links (job URLs) | Medium: URLs come from imports and feeds | Allow only `http:`/`https:`, `rel="noopener noreferrer"`, show the host before opening; never auto-navigate |
| Sensitive data in URLs / logs / storage | Medium | Ids only in URLs and query keys; no salary, contact, message text in `localStorage`, console or error strings |
| Supply chain | Medium | Pinned exact versions, lockfile committed, few dependencies, `npm audit` run on each dependency change |
| Wrong-host requests | Low | One axios instance with fixed base URL from config; absolute URLs rejected by the client |
| Clickjacking / embedding | Low | `frame-ancestors 'none'` in the CSP of the production build |
| Misleading UI (AI proposal shown as done) | High for this product | Status maps from backend values only; confirmation dialogs; "Done" only at `verified` |
| Credential autofill leak on login | Low | Proper `autocomplete="username"` / `current-password`; password never stored |

## Checklist

| Area | Check | Status |
|---|---|---|
| Authentication | Every route except `/login` behind `RequireAuth`; 401 clears session and query cache; `next` param restricted to same-origin paths (no open redirect) | Planned (001) |
| Token handling | Token only in the auth store and `localStorage`; never logged; never in a URL; not sent to any host but the API | Planned (001) |
| Login | Generic error for bad credentials; 429 shows retry time; no username enumeration in copy | Planned (001) |
| Output encoding | `grep dangerouslySetInnerHTML src` returns nothing; `innerHTML` unused | Planned (001, each task) |
| Links | All external anchors through one `ExternalLink` component enforcing scheme and rel | Planned (004) |
| Input validation | Zod limits mirror backend limits; server `details` mapped to fields; backend stays authoritative | Planned (each form) |
| Request bodies | Built explicitly, no spreading of form state into requests (backend `extra="forbid"`) | Planned (each form) |
| Storage | Only the keys in [database.md](database.md) exist in `localStorage`/`sessionStorage`; none holds sensitive data | Planned (001, 007) |
| CSP | Production build ships a `Content-Security-Policy` meta/header: `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self' <API origin>; frame-ancestors 'none'; base-uri 'none'`; no inline scripts except a hashed theme bootstrap | Planned (001) |
| Secrets | No keys, tokens or credentials in source, `.env.example` or the bundle; only `VITE_API_BASE_URL` and `VITE_ENABLE_MOCKS` | Planned (001) |
| Mocks | MSW and `src/mocks` excluded from production bundles (dynamic import behind `import.meta.env.DEV` and the flag); verified by a build check | Planned (001) |
| Dependencies | Exact versions, lockfile, `npm audit --omit=dev` clean or exceptions recorded | Planned (each dependency change) |
| Third parties | No analytics, CDNs, remote fonts or tracking; `grep` the built `dist` for external hosts | Planned (001) |
| Error display | No stack traces, SQL or paths shown; request id shown for support | Planned (001) |
| Sensitive actions | Approve/reject/delete/verify behind confirmation; the UI never calls helper-owned queue endpoints (`start`, `filled`, `verification`, `challenge`, `fail`) | Planned (003) |
| Assistant | AI text rendered as text; sources and confidence shown; no execution of AI output; pending approvals never displayed as executed | Planned (006) |
| Privacy in tests and fixtures | Fixtures contain obviously fake data only | Planned (each task) |

## Not covered (future work)

- Authenticated cookie sessions (`HttpOnly`) would need a backend change; the current JWT
  bearer design is kept.
- Exposing the app beyond `127.0.0.1` needs its own reviewed design together with the backend
  (HTTPS, headers served by a real server).
- Automated dependency scanning in CI beyond `npm audit`.
