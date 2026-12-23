# `@vibe-kit/api` Architecture

`apps/api` is a Hono + Bun API using a strict layered architecture, class-based dependency injection over Hono context (`c.var`), and build-time file-based route generation that preserves end-to-end Hono RPC types (`AppType`).

## Request Lifecycle

```text
HTTP Request
  │
  ▼
app.ts
  ├── CORS (/api/*)
  ├── Isolated Better Auth handlers (/api/auth/*, /api/admin/auth/*)
  ├── injectServices(services) ──► attaches services onto c.var
  └── .route("/api", routes)   ──► generated static chain (routes.gen.ts)
        │
        ▼
Route Handler (src/routes/**/*.ts)
  ├── Auth middleware (requireWebAuth / requireAdminAuth via c.var.sessionService)
  ├── Validation (zValidator using @vibe-kit/shared schemas)
  ├── Calls c.var.<domain>Service
  └── Maps result / null / discriminated union → c.json(..., status)
        │
        ▼
Service (src/services/*.service.ts)
  ├── Pure business logic & orchestration
  ├── Depends ONLY on repository interfaces (I*Repository)
  └── Zero Hono or Drizzle imports
        │
        ▼
Repository (src/repositories/*.repository.ts)
  ├── Sole layer allowed to import drizzle-orm or @vibe-kit/db tables
  ├── Implements I*Repository interface
  └── Enforces data-access invariants (e.g. userId ownership scoping)
```

## Directory Layout

```text
apps/api/
├── scripts/
│   ├── generate-routes.ts    # Scans src/routes and writes src/routes/routes.gen.ts
│   └── dev.ts                # Generates routes, watches src/routes, runs bun --hot
└── src/
    ├── index.ts              # Bun.serve entrypoint
    ├── env.ts                # Zod-validated env config
    ├── app.ts                # createApp(services) factory, exports app & AppType
    ├── container.ts          # Composition root: Services type + createServices(db)
    ├── auth/
    │   ├── web-auth.ts       # Web user Better Auth instance (web.* cookie)
    │   └── admin-auth.ts     # Admin Better Auth instance (admin.* cookie, signup disabled)
    ├── lib/
    │   └── pagination.ts     # PageRequest, Paginated<T>, toPageRequest, toPaginated
    ├── middleware/
    │   ├── services.ts       # ServiceVariables & injectServices(services)
    │   └── auth.ts           # requireWebAuth & requireAdminAuth (uses c.var.sessionService)
    ├── repositories/         # Drizzle-only data access classes + I*Repository interfaces
    ├── services/             # Business logic classes + I*Service interfaces
    │   └── __tests__/        # DB-free service unit tests (mock repositories)
    ├── routes/               # File-based Hono routers (default exports)
    │   ├── routes.gen.ts     # AUTO-GENERATED static .route() chain (committed)
    │   ├── health.ts         # GET /api/health
    │   ├── admin.ts          # /api/admin/*
    │   ├── v1/notes.ts       # /api/v1/notes/*
    │   └── __tests__/        # DB-free route unit tests (helpers.ts + *.routes.test.ts)
    └── __tests__/
        └── api.test.ts       # End-to-end integration tests against PostgreSQL
```

## Core Design Decisions

### 1. Strict Layer Boundaries (`route → service → repository`)
- **Repositories** are the only files in `apps/api/src` permitted to import `drizzle-orm` or schema tables from `@vibe-kit/db` (outside `auth/` Better Auth adapters).
- **Services** hold business rules, pagination assembly, timestamps (with injectable clocks when needed), and cross-repository aggregation. They depend only on repository interfaces.
- **Routes** handle HTTP concerns only: auth middleware, Zod validation, calling `c.var.<service>`, and choosing HTTP status codes. Routes never import `container.ts` or `@vibe-kit/db`.

### 2. Class-Based DI via Hono Context (`c.set` / `c.var`)
- `src/container.ts` defines the `Services` type against **interfaces** (`INotesService`, `IAdminService`, `IHealthService`, `ISessionService`) and wires real instances in `createServices(db = getDb())`.
- `injectServices(services)` attaches every key of `Services` to `c.var` on `/api/*`.
- Route files type their router with `ServiceVariables` (combined with `WebAuthVariables` or `AdminAuthVariables` when protected).
- Because routes read dependencies from `c.var` rather than module singletons, tests can inject fakes via `createTestApp(fakeServices)` or `createApp(fakeServices)` without touching PostgreSQL or environment variables.

### 3. Build-Time File-Based Routing (Preserving Hono RPC)
- Consumers (`apps/web`, `apps/admin`) import `type { AppType } from "@vibe-kit/api/rpc"` for typed `hc<AppType>` clients.
- Runtime dynamic imports (`Bun.Glob` + `await import()`) would erase route types from `AppType`. Instead, `scripts/generate-routes.ts` emits a static `.route()` chain into `src/routes/routes.gen.ts`.
- **File-to-URL mapping** (all mounted under `/api`):
  - `src/routes/health.ts` → `/api/health`
  - `src/routes/admin.ts` → `/api/admin`
  - `src/routes/v1/notes.ts` → `/api/v1/notes`
  - `src/routes/v1/projects/index.ts` → `/api/v1/projects`
- **Rules enforced by the generator:**
  - Every route file must **default-export** a `Hono` router.
  - Path segments must be lowercase kebab-case (`a-z`, `0-9`, `-`).
  - Ignored automatically: `__tests__/`, `*.test.ts`, `*.d.ts`, files/folders starting with `_`, and `routes.gen.ts`.
  - Duplicate URL paths or generated identifiers fail fast.
- `routes.gen.ts` is **committed to git** so fresh clones typecheck immediately, and `routes:check` runs before `build`, `typecheck`, and `test` to prevent stale commits.

### 4. Preserving Status Codes in Hono RPC Types
- Hono RPC infers response types from explicit `c.json(payload, status)` calls inside route handlers.
- Services therefore return `null` (for not found) or a discriminated union (e.g., `HealthStatus`), and the route maps that to `c.json(..., 404 | 503)`.
- Avoid throwing custom HTTP exceptions to a global `onError` handler for expected domain outcomes, as that hides those error status codes from `AppType`.

### 5. Dual-Pool Auth & Ownership Isolation
- Web users (`users` table, `web.*` cookie) and admins (`admin_users` table, `admin.*` cookie) are strictly isolated via two Better Auth instances wrapped in `SessionService`.
- Protected route files must apply `requireWebAuth` or `requireAdminAuth` at the router level (`.use("*", requireWebAuth)`). Never mix pools.
- Any repository operation on user-owned records must take `userId` in its method signature (e.g., `updateForUser(userId, id, patch)`, `deleteForUser(userId, id)`) and filter by `and(eq(table.id, id), eq(table.userId, userId))`.

### 6. Testing Tiers
1. **Service unit tests** (`src/services/__tests__/*.service.test.ts`): construct the real service class with mocked `I*Repository` fakes. Zero DB, zero env vars.
2. **Route unit tests** (`src/routes/__tests__/*.routes.test.ts`): mount generated `routes` via `createTestApp(createFakeServices())` from `helpers.ts`. Verifies auth guards (`401`), Zod validation (`400`), status codes (`200`, `201`, `404`, `503`), and service arguments. Zero DB, zero env vars.
3. **Integration tests** (`src/__tests__/api.test.ts`): exercises the real `app` against PostgreSQL (Better Auth cookies, CORS, cross-pool isolation, real Drizzle queries).

## Commands

Run from `apps/api` (or via Turborepo from the repo root):

```bash
bun run dev           # Generates routes, watches src/routes, starts hot-reloading server
bun run routes:gen    # Regenerates src/routes/routes.gen.ts
bun run routes:check  # Exits 1 if src/routes/routes.gen.ts is out of date
bun run typecheck     # routes:check + tsc --noEmit
bun run test          # routes:check + all unit, route, and integration tests
bun test src/services src/routes  # Fast DB-free unit & route tests only
```
