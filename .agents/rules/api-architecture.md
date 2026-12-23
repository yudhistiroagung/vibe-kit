---
description: Non-negotiable architectural guardrails for apps/api (route -> service -> repository, DI via c.var, build-time route codegen, RPC type safety, auth isolation, and testing).
---

# `apps/api` Architecture Rules

When creating or modifying anything inside `apps/api`, enforce these invariants (see `apps/api/ARCHITECTURE.md` for full context):

1. **Strict layer boundaries (`route → service → repository`)**
   - Only `src/repositories/*.repository.ts` (and `src/auth/*.ts` Better Auth adapters) may import `drizzle-orm` or table schemas from `@vibe-kit/db`.
   - `src/services/*.service.ts` must depend only on repository interfaces (`I*Repository`) — never import Hono, Drizzle, or `getDb()`.
   - `src/routes/**/*.ts` must handle HTTP only (auth middleware, `zValidator`, calling `c.var.<service>`, returning `c.json`) — never import `container.ts`, repositories, or `@vibe-kit/db`.

2. **Class-based DI through Hono context (`c.var`)**
   - Define an interface (`I<Name>Repository`, `I<Name>Service`) alongside each class.
   - Register every service on the `Services` type (typed by its interface) and wire it in `createServices()` inside `src/container.ts`.
   - Access services in routes and middleware strictly via `c.var.<name>Service` using `ServiceVariables`.

3. **File-based route codegen (never wire routes manually)**
   - Add new routers under `src/routes/` using lowercase kebab-case filenames (`src/routes/v1/<resource>.ts`, `src/routes/<name>.ts`) with `export default new Hono<...>()...`.
   - Never hand-edit `src/routes/routes.gen.ts` and never add `.route(...)` calls to `src/app.ts`.
   - Always run `bun run routes:gen` in `apps/api` after adding, renaming, or deleting any route file.

4. **Preserve Hono RPC (`AppType`) types**
   - Return `null` or discriminated unions from services for expected domain outcomes (not found, degraded health) and map them to explicit `c.json(..., status)` calls in the route handler.
   - Do not throw domain HTTP errors into a global `onError` handler, and do not break the chained Hono method style (`.get().post()...`) on exported routers.

5. **Auth & ownership isolation**
   - Protect web routes with `requireWebAuth` (`WebAuthVariables`) and admin routes with `requireAdminAuth` (`AdminAuthVariables`). Never mix auth pools.
   - Repository mutations/reads on user-owned records must require `userId` in the method signature (e.g., `updateForUser(userId, id, patch)`).

6. **Shared validation & pagination**
   - Put request/param/query Zod schemas in `packages/shared/src/schemas/` and validate with `@hono/zod-validator`.
   - Reuse `toPageRequest` / `toPaginated` from `src/lib/pagination.ts` for paginated endpoints.

7. **Tests & verification**
   - Every new or changed service/route must include DB-free unit tests in `src/services/__tests__/` and `src/routes/__tests__/` (updating `src/routes/__tests__/helpers.ts` with the new fake service).
   - Before finishing, verify `routes:check`, `typecheck` (across the monorepo so RPC consumers stay green), `test`, and `biome check apps/api`.
