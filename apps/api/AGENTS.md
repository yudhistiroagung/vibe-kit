# `apps/api` Agent Instructions

Follow the API architecture rules and runbook in this repository:

- **Architecture overview & design rationale:** [ARCHITECTURE.md](./ARCHITECTURE.md)
- **Mandatory rules & invariants:** [../../.agents/rules/api-architecture.md](../../.agents/rules/api-architecture.md)
- **Step-by-step guide for adding a new route/feature:** [../../.agents/skills/add-api-route/SKILL.md](../../.agents/skills/add-api-route/SKILL.md)

Quick reminders:
- `route → service → repository` only; Drizzle/DB imports live in `src/repositories/` (and `src/auth/`).
- Inject services via `c.var` (`src/container.ts`), never import singletons in routes.
- Add routes as default-exported Hono routers under `src/routes/` and run `bun run routes:gen` — never edit `src/routes/routes.gen.ts` or add manual `.route()` calls in `src/app.ts`.
- Add DB-free service and route unit tests for every change, then verify `routes:check`, `typecheck`, `test`, and `biome check`.
