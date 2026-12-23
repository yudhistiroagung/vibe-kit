# Tasks

## 1. Monorepo & Tooling Scaffold

- [ ] 1.1 Create root `package.json` with Bun workspaces (`apps/*`, `packages/*`), root scripts (`dev`, `build`, `typecheck`, `lint`, `format`, `db:push`, `db:generate`, `db:migrate`, `db:seed`), and Turborepo/Biome dev dependencies; verify `bun install` resolves workspace metadata cleanly.
- [ ] 1.2 Create `turbo.json` defining `build`, `dev` (persistent, uncached), `typecheck`, `lint`, and `format` pipelines with `^build` / dependency ordering; verify `bunx turbo --help` parses the configuration with no errors.
- [ ] 1.3 Create `tsconfig.base.json` (strict TypeScript defaults), single root `biome.json` (covering TS/TSX/JSON/CSS with safe handling for `.astro` files), `.env.example` (all Postgres, auth secrets, seed admin, CORS/cookie domain, app URLs, and cron schedule placeholders), and expand `.gitignore` for build outputs, `.env`, `.turbo`, and generated route trees; verify `bunx biome check .` executes without config errors.

## 2. Shared Package (`@vibe-kit/shared`)

- [ ] 2.1 Scaffold `packages/shared` (`package.json`, `tsconfig.json`, `src/index.ts`) exporting Zod schemas for notes CRUD (`createNoteSchema`, `updateNoteSchema`, `noteIdParamSchema`), pagination query schema, auth form schemas (`loginSchema`, `registerSchema`), inferred TypeScript types, and typed env parsing helpers; verify `bun run typecheck --filter=@vibe-kit/shared` passes.
- [ ] 2.2 Add unit tests in `packages/shared` covering note schema trimming/validation errors and env helper failure on missing required vars; verify `bun test packages/shared` passes.

## 3. Database & Dual-Auth Package (`@vibe-kit/db`)

- [ ] 3.1 Scaffold `packages/db` (`package.json`, `tsconfig.json`, `drizzle.config.ts`, `src/client.ts`, `src/index.ts`) connecting to PostgreSQL 17 via Drizzle ORM; verify `bun run typecheck --filter=@vibe-kit/db` passes.
- [ ] 3.2 Define Drizzle schema files in `packages/db/src/schema/` for web auth (`users`, `sessions`, `accounts`, `verifications`), admin auth (`admin_users`, `admin_sessions`, `admin_accounts`, `admin_verifications`), `notes` (FK -> `users.id` cascade), and `cron_runs`; verify schema exports cleanly and `drizzle-kit generate` creates an initial migration without errors.
- [ ] 3.3 Create idempotent `packages/db/src/seed.ts` reading `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` and hashing via Better Auth's crypto helper (`better-auth/crypto` matching `adminAuth`); verify running the seed script twice against PostgreSQL creates one admin row and exits `0` both times.

## 4. Shared UI Kit (`@vibe-kit/ui-kit`)

- [ ] 4.1 Scaffold `packages/ui-kit` (`package.json`, `tsconfig.json`, `components.json` for `shadcn` CLI, `src/lib/utils.ts`, `src/styles/globals.css` with Tailwind CSS v4 tokens and `@source "../";`); verify workspace imports resolve cleanly with zero build step.
- [ ] 4.2 Add starter `shadcn/ui`-compatible components (`Button`, `Input`, `Label`, `Card`, `Table`, `Badge`, `Textarea`, `Separator`, form field helpers) and export them from `packages/ui-kit/src/index.ts`; verify `bun run typecheck --filter=@vibe-kit/ui-kit` passes.

## 5. API Service (`apps/api`)

- [ ] 5.1 Scaffold `apps/api` (`package.json`, `tsconfig.json`, `src/env.ts`, `src/index.ts`) on Bun + Hono (port 3000) with env-driven CORS (`CORS_ORIGINS`, `credentials: true`) and `GET /api/health` checking PostgreSQL connectivity; verify `curl http://localhost:3000/api/health` returns HTTP `200` when the database is up.
- [ ] 5.2 Implement dual Better Auth instances in `apps/api/src/auth/web-auth.ts` (`basePath: "/api/auth"`, cookie prefix `web`, open email+password signup) and `apps/api/src/auth/admin-auth.ts` (`basePath: "/api/admin/auth"`, cookie prefix `admin`, `disableSignUp: true`), both honoring `trustedOrigins` and optional `COOKIE_DOMAIN` cross-subdomain cookies; verify auth endpoints mount at `/api/auth/*` and `/api/admin/auth/*` and admin signup is rejected.
- [ ] 5.3 Implement isolated middlewares `requireWebAuth` and `requireAdminAuth`, chained `/api/v1/notes` CRUD routes (validated with `@hono/zod-validator` + `@vibe-kit/shared`, strictly scoped to owning web user), and `/api/admin/*` routes (overview stats, sanitized paginated web users list, recent `cron_runs` logs), exporting `export type AppType = typeof routes`; verify `bun run typecheck --filter=@vibe-kit/api` passes and cross-pool auth requests return `401`.
- [ ] 5.4 Add API integration/route tests covering health check, invalid note payload (`400`), cross-user note isolation (`404`), and web-vs-admin auth rejection (`401`); verify `bun test apps/api` passes against a running test database.

## 6. Cron Worker (`apps/cron`)

- [ ] 6.1 Scaffold `apps/cron` (`package.json`, `tsconfig.json`, `src/env.ts`, `src/runner.ts`, `src/jobs/index.ts`) with a typed job registry and run wrapper that inserts `running` and updates `success`/`failed` records in `cron_runs` via `@vibe-kit/db`; verify `bun run typecheck --filter=@vibe-kit/cron` passes.
- [ ] 6.2 Implement `cleanup-expired-sessions` job deleting only expired rows from `sessions` and `admin_sessions` and returning deleted counts in `cron_runs.details`; verify a targeted test inserts expired + active rows for both tables, runs the job, preserves active rows, and logs a `success` record.
- [ ] 6.3 Wire `src/index.ts` (`croner` scheduler daemon with `SIGINT`/`SIGTERM` graceful shutdown closing DB connections) and `src/cli.ts` (`bun run job <name>` exiting `0` on success, non-zero on failure/unknown job); verify `bun run --cwd apps/cron job cleanup-expired-sessions` exits `0` and `bun run --cwd apps/cron job does-not-exist` exits non-zero printing available job names.

## 7. Web SPA (`apps/web`)

- [ ] 7.1 Scaffold `apps/web` (React + Vite on port 5173 with `/api` proxy to `http://localhost:3000`, Tailwind v4 importing `@vibe-kit/ui-kit/styles`, `@tanstack/router-plugin` file-based routing, TanStack Query provider, `webAuth` client, and Hono RPC `hc<AppType>` client); verify `bun run build --filter=@vibe-kit/web` succeeds and emits styles used by `@vibe-kit/ui-kit`.
- [ ] 7.2 Implement `/login`, `/register`, and auth-guarded `/notes` routes using `react-hook-form` + `@vibe-kit/shared` Zod resolvers, TanStack Query mutations/queries, and `@vibe-kit/ui-kit` components (redirecting unauthenticated visitors from `/notes` to `/login`); verify `bun run typecheck --filter=@vibe-kit/web` passes.

## 8. Admin SPA (`apps/admin`)

- [ ] 8.1 Scaffold `apps/admin` (React + Vite on port 5174 with `/api` proxy to `http://localhost:3000`, Tailwind v4 importing `@vibe-kit/ui-kit/styles`, `@tanstack/router-plugin` file-based routing, TanStack Query provider, `adminAuth` client, and Hono RPC `hc<AppType>` client); verify `bun run build --filter=@vibe-kit/admin` succeeds.
- [ ] 8.2 Implement login-only `/login` route (no signup route or link) and protected dashboard routes displaying summary metrics, registered web users table, and `cron_runs` history via `@vibe-kit/ui-kit` components; verify `bun run typecheck --filter=@vibe-kit/admin` passes and no public registration route exists.

## 9. Standalone Landing App (`apps/landing`)

- [ ] 9.1 Scaffold `apps/landing` (Astro + Tailwind CSS v4 on port 4321 with zero dependencies on `@vibe-kit/ui-kit`, `apps/api`, or `@vibe-kit/db`) with a starter page featuring hero, tech stack highlights, and CTA links targeting `PUBLIC_WEB_APP_URL`; verify `bun run build --filter=@vibe-kit/landing` produces static output cleanly.

## 10. Dockerization

- [ ] 10.1 Create root `docker-compose.yml` running PostgreSQL 17 with named volume, port mapping matching `.env.example`, and `pg_isready` healthcheck; verify `docker compose up -d` starts Postgres and reports `healthy`.
- [ ] 10.2 Create `nginx.conf` files (SPA `try_files $uri /index.html` fallback for `web`/`admin`, static config for `landing`) and multi-stage `turbo prune --docker` `Dockerfile`s for all five apps (`oven/bun` for `api`/`cron`, `nginx:alpine` for `web`/`admin`/`landing`) accepting frontend build args (`VITE_API_URL`, `PUBLIC_WEB_APP_URL`); verify each image builds via `docker build -f apps/<app>/Dockerfile .`.
- [ ] 10.3 Create `docker-compose.prod.yml` orchestrating PostgreSQL 17 and all five built app containers with environment wiring and healthchecks; verify `docker compose -f docker-compose.prod.yml config` validates cleanly.

## 11. End-to-End Verification

- [ ] 11.1 Run workspace-wide quality gates (`bun run lint`, `bun run typecheck`, `bun run build`) from the repository root and confirm all pass cleanly.
- [ ] 11.2 Against the local Postgres compose database, run schema push/migration and admin seed, verify web signup/login + notes CRUD + admin login + dashboard users/cron log reads, confirm dual-auth isolation (web cookie rejected on `/api/admin/*`, admin cookie rejected on `/api/v1/*`, web credentials rejected on admin login, both cookies coexist in one browser), and run `bun run --cwd apps/cron job cleanup-expired-sessions`.
- [ ] 11.3 Build and smoke-test the full `docker-compose.prod.yml` stack (API `/api/health` returns `200`, `web`/`admin` deep route refreshes return `200` with `index.html`, `landing` serves static HTML) and tear down cleanly.

## Workflow follow-up

- After implementation tasks are complete, review and archive the change via `/openspec-archive-change`.
