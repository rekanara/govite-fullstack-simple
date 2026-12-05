# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

Backend layering rules (what each of `domain`/`application`/`infrastructure`/`interface/http` may import, how to add a feature) are in @be/ARCHITECTURE.md.

## Running a single test

- Go unit: `cd be && go test ./internal/users/... -run TestName`
- Go e2e (real Postgres, `docker compose up -d postgres_test` first; without `TEST_DATABASE_URL` these tests skip silently):
  `cd be && TEST_DATABASE_URL=postgres://app:app@localhost:5466/app_test?sslmode=disable go test -p 1 ./internal/server -run TestName`
  Add `TEST_MINIO_ENDPOINT=localhost:9130` (and `docker compose up -d minio`) to include storage tests.
- FE unit: `cd fe && pnpm exec vitest run src/lib/auth-context.test.ts -t "name"`
- Playwright: `scripts/e2e.sh <spec-or-grep args>` (extra args go to `playwright test`).

## Cross-cutting change checklist

The BE/FE contract is kept in sync by hand plus codegen, so a single change usually touches several places:

- New/changed route: handler in `internal/<feature>/interface/http`, permission in `internal/policy`, `internal/platform/docs/openapi.json` (else `TestOpenAPICoversRuntimeRoutes` fails), zod schema in `fe/src/contracts`, API client in `fe/src/features/<name>`.
- New error code: `kernel.E` var in the feature's `domain` + Indonesian message in `internal/platform/httpx/envelope.go`.
- New table: goose migration, `queries/*.sql` + `sqlc generate`, TRUNCATE list in `internal/server/server_test.go`.
- Policy change: `make gen` then `make seed`.

## CI

`.github/workflows/ci.yml` runs `be` (gofmt/vet, govulncheck, API e2e with MinIO, build), `fe` (`pnpm audit --prod`, lint, typecheck, unit, build) and `e2e` (Playwright).
