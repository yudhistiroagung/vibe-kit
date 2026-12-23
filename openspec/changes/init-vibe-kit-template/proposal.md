# Proposal

## Why

Starting a new full-stack project with Bun, Turborepo, Hono, Drizzle, PostgreSQL, Better Auth, React, Astro, and Docker requires repeating substantial wiring (workspace boundaries, strict auth isolation, typed API contracts, shared UI components, background workers, and production builds). `vibe-kit` establishes a reusable, Dockerized project template with a working vertical slice so every new project starts with verified end-to-end integrations instead of fragile boilerplate.

## What Changes

- Initialize a Bun workspaces + Turborepo monorepo using `@vibe-kit/*` package scope, strict TypeScript configuration, and a single root `biome.json`.
- Add `@vibe-kit/shared` with reusable Zod schemas, shared types, and environment validation helpers shared across backend and frontend apps.
- Add `@vibe-kit/db` with Drizzle ORM, PostgreSQL 17 connection/migration tooling, strictly isolated web and admin auth tables, sample domain tables (`notes`, `cron_runs`), and an initial admin seed script.
- Add `@vibe-kit/ui-kit` as a Tailwind CSS v4 JIT internal React component package with `shadcn` CLI configured directly inside the package for shared use by `apps/web` and `apps/admin`.
- Add `apps/api` (Hono on Bun, port 3000) mounting two completely isolated Better Auth instances (`webAuth` at `/api/auth/*`, `adminAuth` at `/api/admin/auth/*`), protected route groups (`/api/v1/*`, `/api/admin/*`), `@hono/zod-validator`, Hono RPC `AppType` export, and subdomain-ready CORS / cookie configuration.
- Add `apps/web` (React + Vite, port 5173) with file-based TanStack Router, TanStack Query, `react-hook-form`, Zod, `@vibe-kit/ui-kit`, Hono RPC client, Vite `/api` dev proxy, email+password signup/login, and an authenticated notes CRUD vertical slice.
- Add `apps/admin` (React + Vite, port 5174) with file-based TanStack Router, TanStack Query, `react-hook-form`, Zod, `@vibe-kit/ui-kit`, Hono RPC client, Vite `/api` dev proxy, email+password login only (public signup disabled), and an admin dashboard displaying web users, summary stats, and cron execution logs.
- Add `apps/landing` (Astro + Tailwind CSS v4, port 4321) as a standalone marketing starter independent of `@vibe-kit/ui-kit`.
- Add `apps/cron` as a Bun worker powered by `croner` that also supports one-shot CLI execution (`bun run job <name>`), connecting directly to `@vibe-kit/db` with an expired-session cleanup job logging to `cron_runs`.
- Add local dev `docker-compose.yml` (PostgreSQL 17 with healthcheck and persistent volume), production multi-stage `turbo prune --docker` `Dockerfile`s for all 5 apps (`oven/bun` and `nginx:alpine`), `docker-compose.prod.yml`, and root `.env.example`.

### Non-Goals

- External OAuth providers, MFA/passkeys, password reset email delivery, or billing/subscriptions.
- Sharing `@vibe-kit/ui-kit` with `apps/landing` (kept standalone Astro + Tailwind v4).
- Pre-bundled library builds for internal packages during dev (uses workspace source / JIT compilation).
- Kubernetes manifests, Terraform, or cloud-specific CI/CD pipelines.
- OpenAPI/Swagger codegen (uses Hono RPC `hc<AppType>` + shared Zod schemas).

## Capabilities

### New Capabilities

- `monorepo-foundation`: Bun workspaces, Turborepo task pipeline, `@vibe-kit/*` package scope, strict TypeScript base config, root `biome.json`, and `@vibe-kit/shared` Zod schemas and environment helpers.
- `database-and-dual-auth`: `@vibe-kit/db` Drizzle ORM schema/migrations/seed on PostgreSQL 17 and strictly isolated `webAuth` and `adminAuth` Better Auth configurations with separate tables, separate cookie prefixes, email+password auth, and disabled admin public signup.
- `api-service`: `apps/api` Hono server with isolated auth route mounts and middlewares, `@hono/zod-validator` + Hono RPC `AppType` export, health/web CRUD/admin endpoints, and subdomain-ready CORS/`trustedOrigins`/`COOKIE_DOMAIN` support.
- `ui-kit-and-frontend-apps`: `@vibe-kit/ui-kit` (Tailwind v4 JIT source + `shadcn` CLI), `apps/web` (signup/login + notes CRUD), `apps/admin` (login-only admin dashboard), and `apps/landing` (standalone Astro + Tailwind v4 starter).
- `cron-worker`: `apps/cron` Bun worker with `croner` scheduler daemon and one-shot CLI runner (`bun run job <name>`), direct `@vibe-kit/db` access, and expired-session cleanup job writing `cron_runs` records.
- `docker-deployment`: Local dev `docker-compose.yml` (PostgreSQL 17), multi-stage `turbo prune --docker` production `Dockerfile`s for all 5 apps, `docker-compose.prod.yml`, nginx configs, and root `.env.example`.

### Modified Capabilities

<!-- None: greenfield template repository with no existing specs. -->

## Impact

- Creates the initial monorepo structure (`package.json`, `turbo.json`, `biome.json`, `tsconfig.base.json`, `.env.example`, updated `.gitignore`).
- Creates 3 workspace packages: `packages/shared`, `packages/db`, `packages/ui-kit`.
- Creates 5 workspace apps: `apps/api`, `apps/cron`, `apps/web`, `apps/admin`, `apps/landing`.
- Creates containerization files: `docker-compose.yml`, `docker-compose.prod.yml`, `apps/*/Dockerfile`, and nginx config files for static apps.
- No existing code or specs are modified or removed.
