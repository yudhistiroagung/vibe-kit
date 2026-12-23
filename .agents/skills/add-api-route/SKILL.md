---
name: add-api-route
description: >-
  Step-by-step runbook for adding a new route, endpoint, or domain feature to apps/api
  following the repository -> service -> route architecture, c.var dependency injection,
  file-based route codegen, Hono RPC type preservation, and DB-free unit testing.
  Use whenever the user asks to add a new API route, endpoint, CRUD resource, or service in apps/api.
---

# Add an API Route in `apps/api`

Follow this exact sequence so layering, DI, route codegen, Hono RPC (`AppType`), and tests stay consistent. Refer to [ARCHITECTURE.md](../../../apps/api/ARCHITECTURE.md) for rationale and existing implementations (`v1/notes.ts`, `admin.ts`, `health.ts`).

## Step 1 — Shared Zod Schemas (`packages/shared`)

If the endpoint accepts body, query, or param inputs:
1. Add or update schemas in `packages/shared/src/schemas/<domain>.ts` and export both schemas and inferred types from `packages/shared/src/index.ts`.
2. Reuse `paginationQuerySchema` from `@vibe-kit/shared` for paginated list endpoints.

## Step 2 — Repository (`apps/api/src/repositories/<domain>.repository.ts`)

1. Export row/input/patch types inferred from `@vibe-kit/db` (`typeof table.$inferSelect`, etc.).
2. Export an `I<Domain>Repository` interface and a class `<Domain>Repository implements I<Domain>Repository` accepting `private readonly db: Database` in the constructor.
3. Keep **all** `drizzle-orm` queries here. For user-owned records, require `userId` in method signatures (`findAllByUser`, `updateForUser`, `deleteForUser`) and filter by `and(eq(table.id, id), eq(table.userId, userId))`.
4. Return `null` when a single-row lookup/update/delete matches nothing.

## Step 3 — Service (`apps/api/src/services/<domain>.service.ts`)

1. Export an `I<Domain>Service` interface and a class `<Domain>Service implements I<Domain>Service` taking `I*Repository` interfaces in the constructor (and an optional `private readonly now: () => Date = () => new Date()` if setting timestamps).
2. Keep services free of Hono and Drizzle imports.
3. Use `toPageRequest` and `toPaginated` from `../lib/pagination` for paginated endpoints.
4. Return `null` or discriminated unions for expected error states (do not throw HTTP errors — routes map them to status codes so Hono RPC keeps full return types).

## Step 4 — Wire into the DI Container (`apps/api/src/container.ts`)

1. Add `<domain>Service: I<Domain>Service` to the `Services` type.
2. Instantiate `<Domain>Repository` and `<Domain>Service` inside `createServices(db)` and include it in the returned object.
   - `injectServices` automatically exposes every key of `Services` on `c.var`.

## Step 5 — Route File (`apps/api/src/routes/...`)

1. Pick the file path to match the desired URL under `/api` (lowercase kebab-case segments only):
   - User-facing versioned API: `apps/api/src/routes/v1/<resource>.ts` → `/api/v1/<resource>`
   - Admin API: extend `apps/api/src/routes/admin.ts` or add `apps/api/src/routes/admin/<resource>.ts` → `/api/admin/<resource>`
   - Public/system route: `apps/api/src/routes/<name>.ts` → `/api/<name>`
2. **Default-export** a chained `Hono` router (chaining is required for `AppType` inference):

```ts
import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import { type WebAuthVariables, requireWebAuth } from "../../middleware/auth";
import type { ServiceVariables } from "../../middleware/services";

export default new Hono<{ Variables: ServiceVariables & WebAuthVariables }>()
  .use("*", requireWebAuth)
  .get("/", async (c) => {
    const items = await c.var.myService.listForUser(c.var.webUser.id);
    return c.json({ items });
  });
```

3. Choose the matching auth middleware (`requireWebAuth` + `WebAuthVariables`, `requireAdminAuth` + `AdminAuthVariables`, or none only for explicitly public routes).
4. Return explicit status codes (`c.json({ item }, 201)`, `c.json({ error: "..." }, 404)`) directly from handlers.
5. Do **not** touch `src/app.ts` or hand-edit `src/routes/routes.gen.ts`.

## Step 6 — Regenerate Route Manifest

Run from `apps/api`:

```bash
bun run routes:gen
```

Confirm `src/routes/routes.gen.ts` now imports and mounts the new file.

## Step 7 — Add DB-Free Unit Tests

1. **Service unit test** — `apps/api/src/services/__tests__/<domain>.service.test.ts`:
   - Mock `I<Domain>Repository` with `bun:test` `mock()` + `satisfies I<Domain>Repository`.
   - Cover happy paths, field filtering/timestamps/pagination, and `null`/error branches.
2. **Route unit test** — `apps/api/src/routes/__tests__/<domain>.routes.test.ts`:
   - Add a fake `<domain>Service` (`satisfies I<Domain>Service`) to `createFakeServices()` in `apps/api/src/routes/__tests__/helpers.ts`.
   - Test with `createTestApp(services)` covering: `401` unauthenticated (and wrong auth pool if applicable), `400` invalid input/params, `404` when service returns `null`, and happy-path status codes + arguments passed to the service.

## Step 8 — Verify Everything

Run all checks before completing the task:

```bash
# In apps/api
bun run routes:check
bun test src/services src/routes   # Fast DB-free check
bun run test                       # Full suite (includes DB integration tests if Postgres is running)

# From repo root
bunx biome check apps/api
bunx turbo run typecheck           # Confirms web/admin Hono RPC clients still typecheck
```
