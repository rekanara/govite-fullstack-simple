# govite-fullstack-simple

Reusable fullstack starter: Go API + one plain Vite/React admin app. Each side runs on its own.

```
be/   Go 1.26, Fiber v2, pgx + sqlc, goose migrations
fe/   one Vite + React app (one package.json, one vite.config.ts)
```

![Dashboard](screenshots/dashboard.png)

## Screenshots

The admin uses the Nara theme on top of shadcn/ui: Inter, flat bordered cards, one indigo accent, and a checked dark mode. Theme values live in `fe/src/styles/theme.css`. Names and emails in the screenshots are made-up demo data.

| | |
| --- | --- |
| ![Sign in](screenshots/login-light.png) Sign in | ![Users](screenshots/users.png) Users: filters, bulk actions, export/import |
| ![User detail](screenshots/user-detail.png) User detail | ![Roles](screenshots/roles.png) Roles: permission matrix with scopes |
| ![Settings](screenshots/settings.png) Settings | ![Audit log](screenshots/audit-log.png) Audit log |
| ![Announcements](screenshots/announcements.png) Announcements | ![Notifications](screenshots/notifications.png) Notifications |
| ![System status](screenshots/system-status.png) System status | ![Account](screenshots/account.png) Account: profile, 2FA, sessions |
| ![Permissions](screenshots/permissions.png) Permission catalog | ![Search](screenshots/search.png) Menu search (Ctrl K) |
| ![Webhooks](screenshots/webhooks.png) Webhook events | ![API keys](screenshots/api-keys.png) API keys |

Dark mode:

| | |
| --- | --- |
| ![Dashboard, dark](screenshots/dashboard-dark.png) Dashboard | ![Users, dark](screenshots/users-dark.png) Users |
| ![Roles, dark](screenshots/roles-dark.png) Roles | ![Sign in, dark](screenshots/login-dark.png) Sign in |

## How it differs from govite-fullstack

Same product, same features, same HTTP contract. Only the frontend layout is simpler:

| | govite-fullstack | govite-fullstack-simple |
| --- | --- | --- |
| Frontend | pnpm workspace: `apps/admin`, `apps/e2e`, `packages/ui`, `packages/contracts` | one app in `fe/` |
| UI primitives (shadcn) | `@app/ui/components/*` | `fe/src/components/ui/*` (`@/components/ui/*`) |
| `cn` helper, hooks, global CSS | `@app/ui/lib/utils`, `@app/ui/hooks/*`, `@app/ui/globals.css` | `@/lib/utils`, `@/hooks/*`, `@/styles/globals.css` |
| Contracts (zod schemas, permission catalog) | `@app/contracts` | `fe/src/contracts` (`@/contracts`) |
| Playwright | `apps/e2e` package | `fe/e2e/` + `fe/playwright.config.ts` |
| Unit test config | per-package `vitest.config.ts` | `test` block in `fe/vite.config.ts` |
| Host ports | 3000, 5173, 5434, … | offset, see [Ports](#ports) |

The backend is govite's, unchanged apart from host ports in `.env.example`/`Makefile`, the `make gen` output path (`fe/src/contracts/generated.ts`) and security patch bumps. railsvite-fullstack's Rails API stays a drop-in replacement for `be/`.

## Features

- Auth: JWT access token + rotating refresh cookie (reuse revokes the session), forgot/reset password (web link or mobile OTP), invites, email verification, session list/revoke, mobile clients via `X-Client: mobile`.
- RBAC: roles, permission catalog, `self|team|all` scopes, role-required TOTP 2FA with backup codes.
- Users: list/sort/filter, bulk actions, soft delete/restore, CSV/XLSX export, CSV import with preview.
- Audit log with filters and CSV export. App settings and public branding. Health, Prometheus-style metrics and system status.
- Notifications: in-app + optional FCM push, device registration and push opt-outs.
- Announcements: drafts, pinning, image upload and one-time notification on publish.
- Optional MinIO/S3-compatible storage: avatars, branding, announcement images, private signed attachments.
- Verified, idempotent Midtrans webhooks; API key management; daily cleanup with a Postgres advisory lock; optional Sentry.

## Quick start

Needs Go 1.26, Node 24 (>= 20.19), pnpm 10, Docker.

```bash
docker compose up -d postgres redis mailpit minio      # compose project "govite-simple"
cd be && cp .env.example .env && make migrate seed
make dev            # or: make run                     → http://localhost:3050/api/v1
cd fe && pnpm install && cp .env.example .env
pnpm dev                                               # → http://localhost:5193
```

Vite proxies `/api` to `:3050`, so the browser sees one origin (no CORS, refresh cookie just works).
Sign in with `SUPER_ADMIN_EMAIL` / `SUPER_ADMIN_PASSWORD` from `be/.env` (the example values are public: change them before exposing the app).
Super Admin starts without required 2FA; turn it on per role in Roles (the next login shows a QR code). Re-running `make seed` keeps that choice.
Outside production, Swagger UI is at `/api/docs`; raw OpenAPI is at `/api/docs-json` and `/api/docs-yaml`.

## Ports

Chosen not to collide with govite-fullstack, railsvite-fullstack, rails-hotwire-fullstack or nara-shop.

| What | Host port |
| --- | --- |
| API (`make dev` / `make run`) | 3050 |
| Vite dev server | 5193 |
| Vite preview (Playwright) | 4193 |
| API started by `scripts/e2e.sh` | 3060 (`E2E_API_PORT`) |
| Postgres (dev) | 5464 |
| Postgres (tests, tmpfs) | 5466 |
| Redis | 6400 |
| Mailpit SMTP / UI | 1055 / 8055 |
| MinIO API / console | 9130 / 9131 |
| Prod stack web (`docker-compose.prod.yml`) | 8090 |

Inside containers the API still listens on 3000 (nginx proxies to `api:3000`).

## Environment

Backend (`be/.env`, see `be/.env.example` for every key and comment):

| Variable | Purpose |
| --- | --- |
| `APP_ENV`, `APP_PORT`, `LOG_LEVEL` | mode (`production` enables strict checks), listen port, log level |
| `WEB_URL`, `CORS_ORIGIN`, `TRUST_PROXY` | links in emails, extra origins when not same-origin, trust `X-Forwarded-For` |
| `DATABASE_URL`, `REDIS_URL` | Postgres; Redis is optional (empty = in-memory limits, no permission cache) |
| `JWT_ACCESS_SECRET`, `REFRESH_TOKEN_PEPPER` | token signing and refresh-token/2FA secret keying; production refuses `change-me` values |
| `SUPER_ADMIN_EMAIL`, `SUPER_ADMIN_PASSWORD` | account created by `make seed` |
| `SMTP_*` | mail (Mailpit in dev) |
| `THROTTLE_LIMIT`, `LOGIN_THROTTLE_LIMIT`, `WEBHOOK_THROTTLE_LIMIT` | rate limits per minute |
| `MINIO_*`, `STORAGE_PUBLIC_URL` | object storage; empty keys disable uploads (503) |
| `FIREBASE_SERVICE_ACCOUNT_PATH` | FCM push; empty disables |
| `MIDTRANS_SERVER_KEY`, `MIDTRANS_IS_PRODUCTION` | payment webhooks; empty disables |
| `SENTRY_DSN`, `SENTRY_ENVIRONMENT` | error tracking; empty disables |

Frontend (`fe/.env`): `VITE_API_BASE_URL` (default `/api/v1`, same origin). `API_PROXY_TARGET` overrides the dev/preview proxy target (default `http://localhost:3050`).

## Testing

```bash
cd be && make lint test                                       # unit tests
docker compose up -d postgres_test minio && make test-e2e     # API e2e against real Postgres (TEST_MINIO_ENDPOINT=localhost:9130 adds storage tests)
cd fe && pnpm lint && pnpm typecheck && pnpm test && pnpm build
pnpm audit --prod
cd fe && pnpm exec playwright install chromium                # once
scripts/e2e.sh                                                # browser e2e: builds API + app, seeds postgres_test, runs Playwright
API_BASE_URL=http://localhost:3050/api/v1 scripts/smoke.sh    # SUPER_ADMIN_* must not require 2FA
```

CI (`.github/workflows/ci.yml`) runs the same jobs as govite: `be` (gofmt/vet, govulncheck, API e2e with MinIO, build), `fe` (`pnpm audit --prod`, lint, typecheck, unit tests, build) and `e2e` (Playwright).

## Production checklist

- `APP_ENV=production`, strong `JWT_ACCESS_SECRET`, `REFRESH_TOKEN_PEPPER`, `SUPER_ADMIN_PASSWORD`.
- Serve web and API on one origin behind HTTPS (refresh cookie is `Secure`, path `/api/v1/auth`). If they must be on separate origins, set `CORS_ORIGIN` and `VITE_API_BASE_URL`.
- Behind a reverse proxy set `TRUST_PROXY=true` so rate limits see the client IP.
- Set `REDIS_URL` when running more than one API instance (shared rate limits, permission cache).
- Run `api migrate` before serving traffic; `api seed` after changing the permission catalog.
- Replace every placeholder from `.env.example` (`JWT_ACCESS_SECRET`, `REFRESH_TOKEN_PEPPER`, `SUPER_ADMIN_PASSWORD`, MinIO keys). With `APP_ENV=production` the API refuses to boot while the JWT secret or pepper still contains `change-me`.
- Turn on required 2FA for the Super Admin role after the first sign-in.
- Optional production stack (`docker-compose.prod.yml`, project `govite-simple-prod`): nginx serves the SPA on :8090 and proxies `/api` to the API.

```bash
export DB_PASSWORD=... JWT_ACCESS_SECRET=... REFRESH_TOKEN_PEPPER=... SUPER_ADMIN_PASSWORD=...
docker compose -f docker-compose.prod.yml run --rm migrate
docker compose -f docker-compose.prod.yml up -d --build
docker compose -f docker-compose.prod.yml run --rm --entrypoint /api api seed
```

## License

MIT, see [LICENSE](LICENSE).
