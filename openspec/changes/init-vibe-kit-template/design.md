# Design

## Context

`vibe-kit` is currently an empty repository initialized with OpenSpec (`spec-driven` schema). See [proposal.md](file:///Users/yudhistiroagung/Projects/vibekeun-template/vibe-kit/openspec/changes/init-vibe-kit-template/proposal.md) for motivation and capability scope, and `specs/*/spec.md` for behavioral requirements.

## Goals / Non-Goals

**Goals:**
- Provide a clean, runnable vertical slice proving every integration in the required stack works together end to end.
- Enforce strict, architectural isolation between web users and admin operators at the database, cookie, middleware, and UI layers.
- Keep local dev fast (native Bun + Vite proxy + JIT workspace packages) while keeping production builds reproducible (`turbo prune --docker` multi-stage images).
- Deliver end-to-end type safety across `api`, `web`, and `admin` without a codegen step.

**Non-Goals:**
- Multi-tenant RBAC, OAuth social providers, email delivery infrastructure, or billing.
- Component sharing into `apps/landing` (kept intentionally lightweight and standalone).
- Pre-compiled `dist/` output for internal packages (`@vibe-kit/shared`, `@vibe-kit/db`, `@vibe-kit/ui-kit`) during local development.

## Architecture & Package Graph

```text
vibe-kit/  (Bun workspaces + Turborepo + Biome + strict TypeScript)
+--- apps/
|    +--- landing/   Astro + Tailwind v4          (standalone, :4321)
|    +--- web/       React + Vite + TanStack R/Q  (:5173, /api proxy in dev)
|    +--- admin/     React + Vite + TanStack R/Q  (:5174, /api proxy in dev)
|    +--- api/       Hono + Dual Better Auth      (:3000, exports AppType)
|    +--- cron/      Bun + croner + CLI runner    (direct DB access)
|
+--- packages/
|    +--- ui-kit/    @vibe-kit/ui-kit   (shadcn/ui + Tailwind v4 JIT source)
|    +--- db/        @vibe-kit/db       (Drizzle ORM + PG17 + seed)
|    +--- shared/    @vibe-kit/shared   (Zod schemas + env helpers + types)
|
+--- docker-compose.yml       Local dev PostgreSQL 17
+--- docker-compose.prod.yml  Full containerized stack verification
+--- apps/*/Dockerfile        Multi-stage turbo prune --docker builds
```

### Dependency Flow

```text
  apps/landing       (no @vibe-kit/* dependencies)

  apps/web   ------> @vibe-kit/ui-kit
             ------> @vibe-kit/shared
             --type-> @vibe-kit/api (AppType for Hono RPC hc<AppType>)

  apps/admin ------> @vibe-kit/ui-kit
             ------> @vibe-kit/shared
             --type-> @vibe-kit/api (AppType for Hono RPC hc<AppType>)

  apps/api   ------> @vibe-kit/db
             ------> @vibe-kit/shared

  apps/cron  ------> @vibe-kit/db
             ------> @vibe-kit/shared
```

Note: `apps/web` and `apps/admin` import only `import type { AppType }` from `apps/api` (via workspace devDependency or path alias pointing to `apps/api/src/index.ts`), ensuring zero backend runtime code enters frontend bundles.

### Concrete Drizzle Table Layout (`@vibe-kit/db`)

| Group | Table | Key Columns / Notes |
|---|---|---|
| Web Auth | `users` | `id` (text PK), `name`, `email` (unique), `email_verified`, `image`, `created_at`, `updated_at` |
| Web Auth | `sessions` | `id` (text PK), `expires_at`, `token` (unique), `ip_address`, `user_agent`, `user_id` (FK -> `users.id` cascade), timestamps |
| Web Auth | `accounts` | `id` (text PK), `account_id`, `provider_id`, `user_id` (FK -> `users.id` cascade), `password`, token/expiry columns, timestamps |
| Web Auth | `verifications` | `id` (text PK), `identifier`, `value`, `expires_at`, timestamps |
| Admin Auth | `admin_users` | Mirror of `users` in isolated table |
| Admin Auth | `admin_sessions` | Mirror of `sessions`, FK -> `admin_users.id` cascade |
| Admin Auth | `admin_accounts` | Mirror of `accounts`, FK -> `admin_users.id` cascade |
| Admin Auth | `admin_verifications` | Mirror of `verifications` in isolated table |
| Domain | `notes` | `id` (uuid PK defaultRandom), `user_id` (text FK -> `users.id` cascade), `title`, `content`, `created_at`, `updated_at` |
| Ops | `cron_runs` | `id` (uuid PK defaultRandom), `job_name`, `status` (`running` \| `success` \| `failed`), `details` (jsonb), `error_message` (text nullable), `started_at`, `finished_at` |

## Decisions

### 1. Dual Better Auth Instances for Strict Isolation
- **Choice**: Instantiate two separate `betterAuth(...)` objects in `apps/api/src/auth/`:
  - `webAuth`: `basePath: "/api/auth"`, `secret: env.BETTER_AUTH_SECRET`, `advanced: { cookiePrefix: "web" }`, Drizzle adapter mapped to `users`/`sessions`/`accounts`/`verifications`, `emailAndPassword: { enabled: true }`.
  - `adminAuth`: `basePath: "/api/admin/auth"`, `secret: env.ADMIN_AUTH_SECRET`, `advanced: { cookiePrefix: "admin" }`, Drizzle adapter mapped to `admin_users`/`admin_sessions`/`admin_accounts`/`admin_verifications`, `emailAndPassword: { enabled: true, disableSignUp: true }`.
- **Alternative considered**: Single Better Auth instance with `admin` plugin role checks. Rejected because the template explicitly requires web users and admin operators to be separate identity pools that cannot cross-authenticate or collide in the browser.
- **Seed path**: `packages/db/src/seed.ts` creates the initial admin user using Better Auth's own server-side `hashPassword` (or `adminAuth.api` / direct adapter) so password hashing always matches runtime verification.

### 2. Subdomain Production Topology + Vite Dev Proxy
- **Choice**:
  - Production targets subdomains (`example.com`, `app.example.com`, `admin.example.com`, `api.example.com`).
  - `apps/api` configures Hono `cors()` and both Better Auth `trustedOrigins` from comma-separated `CORS_ORIGINS`. When `COOKIE_DOMAIN` is non-empty (e.g. `.example.com`), enable `crossSubDomainCookies: { enabled: true, domain: env.COOKIE_DOMAIN }`.
  - Local dev runs on separate ports (`4321`, `5173`, `5174`, `3000`), with Vite dev server proxying `/api` -> `http://localhost:3000` in both `apps/web` and `apps/admin` so cookies behave identically to same-origin in dev without HTTPS requirements.
- **Alternative considered**: Single domain with path prefixes (`/app`, `/admin`, `/api`) behind a mandatory reverse proxy. Rejected because independent subdomain deployment better matches multi-app scaling (`landing` on static CDN, `web`/`admin` separate, `api` on Bun container).

### 3. Hono RPC (`hc<AppType>`) + Shared Zod Schemas
- **Choice**:
  - Chain routes directly on Hono router instances (`new Hono().get(...).post(...)`) and compose them into `const routes = app.route("/api/v1", v1Routes).route("/api/admin", adminRoutes)` before exporting `export type AppType = typeof routes`.
  - Keep Zod request/response schemas in `@vibe-kit/shared` so `@hono/zod-validator` on the backend and `@hookform/resolvers/zod` on the frontend share a single source of truth.
- **Alternative considered**: OpenAPI + `openapi-typescript` codegen (extra build step and boilerplate) or untyped `fetch` (loses compile-time route/method checks).

### 4. `@vibe-kit/ui-kit` as Tailwind v4 JIT Internal Package
- **Choice**:
  - Export TypeScript/TSX source files directly from `packages/ui-kit/src/index.ts` and component subpaths.
  - Provide `packages/ui-kit/src/styles/globals.css` with Tailwind v4 theme variables and `@source "../";` so any consuming app (`apps/web`, `apps/admin`) automatically scans and compiles classes used in `ui-kit`.
  - Configure `packages/ui-kit/components.json` so `bunx shadcn add <component>` can be executed directly inside `packages/ui-kit`.
- **Alternative considered**: Pre-bundling `ui-kit` with `tsup`/Vite library mode. Rejected because it slows iteration and duplicates CSS builds.

### 5. `apps/cron` Dual-Mode Runner
- **Choice**:
  - Maintain a typed job registry (`Record<string, CronJob>`) where every job is wrapped by an execution helper that writes `running` -> `success` / `failed` rows into `cron_runs`.
  - Default entrypoint (`src/index.ts`) registers jobs with `croner` and handles `SIGINT`/`SIGTERM` gracefully.
  - CLI entrypoint (`src/cli.ts`, invoked via `bun run job <name>`) executes one job and exits `0`/`1`.
- **Alternative considered**: Calling `apps/api` over HTTP via a cron secret token. Rejected in favor of direct `@vibe-kit/db` access so `cron` works reliably even when `api` is scaling or restarting and keeps maintenance logic off the public HTTP surface.

### 6. Multi-Stage Docker Builds via `turbo prune --docker`
- **Choice**:
  - Each app has a `Dockerfile` using a `pruner` stage (`turbo prune @vibe-kit/<app> --docker`), an `installer` stage copying `out/json/` + `bun.lock` for cached `bun install --frozen-lockfile`, a `builder` stage copying `out/full/`, and a minimal `runner` stage (`oven/bun:1-slim` for `api`/`cron`, `nginx:alpine` with custom `nginx.conf` for `web`/`admin`/`landing`).
  - Frontend build-time `VITE_API_URL` and `PUBLIC_WEB_APP_URL` are accepted via Docker `ARG` / `ENV` during the build stage.

## Risks / Trade-offs

- **Hono RPC TypeScript inference latency** → Chain routes explicitly on sub-routers and avoid deeply nested dynamic middleware compositions; keep `apps/api` emitting declaration-friendly types and test `tsc --noEmit` across `web`/`admin`.
- **Better Auth Drizzle custom table mapping quirks** → Explicitly pass the Drizzle `schema` object mapping Better Auth model keys (`user`, `session`, `account`, `verification`) to `users`/`sessions`/`accounts`/`verifications` for `webAuth` and `adminUsers`/`adminSessions`/`adminAccounts`/`adminVerifications` (with `usePlural: false` or explicit `modelName` table refs) for `adminAuth`, and verify with real signup/login/logout calls during implementation.
- **Tailwind CSS v4 scanning across workspace symlinks** → Include explicit `@source` directives in `packages/ui-kit/src/styles/globals.css` (and verify consuming apps' Vite Tailwind plugin generates classes from `ui-kit`).
- **Astro files under Biome** → Root `biome.json` scopes rules carefully (e.g., disables or excludes `.astro` template sections if the installed Biome version reports partial parsing warnings, while keeping full TS/TSX/JSON/CSS linting active).
- **Bun lockfile layer caching in Docker** → Ensure `turbo prune --docker` output preserves `bun.lock` compatibility across the Bun version pinned in the base image (e.g. `oven/bun:1.2` or latest matching local Bun version).
- **Admin seed credential coupling** → The seed script must hash passwords with the exact same algorithm/options used by `adminAuth` (import Better Auth's `hashPassword` helper from `better-auth/crypto` or invoke `adminAuth` context) and remain idempotent when re-run.
- **Subdomain `COOKIE_DOMAIN` in local dev** → Leave `COOKIE_DOMAIN` unset by default in `.env.example` so localhost cookies work seamlessly with Vite's `/api` proxy without requiring `/etc/hosts` edits.
