# `apps/admin` Agent Instructions

Follow the shared React SPA architecture rules and runbook in this repository:

- **Admin app overview & layout:** [ARCHITECTURE.md](./ARCHITECTURE.md)
- **Canonical SPA architecture & conventions:** [../web/ARCHITECTURE.md](../web/ARCHITECTURE.md)
- **Mandatory rules & invariants:** [../../.agents/rules/web-architecture.md](../../.agents/rules/web-architecture.md)
- **Step-by-step guide for adding a new page/feature:** [../../.agents/skills/add-web-page/SKILL.md](../../.agents/skills/add-web-page/SKILL.md)

Quick reminders:
- Enforce strict unidirectional layers: `routes → pages → hooks → lib`.
- `src/routes/` handles routing only (`createFileRoute`, `beforeLoad` guards/redirects via `adminAuthClient`, mounting a page from `../pages/<feature>`) — never edit `src/routeTree.gen.ts`.
- Split each page in `src/pages/<feature>/` into `index.ts`, `<Page>.tsx` (render-only UI), and `<Page>.hook.ts` (presenter logic).
- Put single-use-case TanStack Query hooks in `src/hooks/<domain>/` with no routing/UI side effects; throw on API/auth errors.
- Use RHF-coupled form primitives from `@vibe-kit/ui-kit` (`FormInput`, `FormTextarea`, `ControlledField`) with Zod schemas from `@vibe-kit/shared`.
- Co-locate unit tests next to source files (`*.test.ts` / `*.test.tsx`) and verify `test`, `typecheck`, `build`, and `biome check apps/admin`.
