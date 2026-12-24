---
description: Non-negotiable architectural guardrails and code conventions for the React SPA apps (apps/web and apps/admin): routes -> pages -> hooks -> lib, render-only page UI + presenter hooks, single-use-case TanStack Query hooks, RHF ui-kit form primitives, and co-located Vitest/RTL tests.
---

# `apps/web` & `apps/admin` Architecture Rules

When creating or modifying anything inside `apps/web` or `apps/admin`, enforce these invariants (see `apps/web/ARCHITECTURE.md` for canonical conventions and `apps/admin/ARCHITECTURE.md` for admin-specific layout/auth details):

1. **Strict unidirectional layer boundaries (`routes → pages → hooks → lib`)**
   - `src/routes/**/*.tsx` may import only from `@tanstack/react-router`, `../pages/<feature>`, and `../lib/auth-client` (for `beforeLoad` session guards using `webAuthClient` in `apps/web` or `adminAuthClient` in `apps/admin`). Never put page UI, form state, or TanStack Query calls inside `src/routes/`.
   - `src/pages/<feature>/<Page>.tsx` is **render-only**: call only `use<Page>()` and render JSX. Never import `apiClient`, `webAuthClient`, `adminAuthClient`, `useQuery`, `useMutation`, `useForm`, `useNavigate`, or `useState` directly in `<Page>.tsx`.
   - `src/pages/<feature>/<Page>.hook.ts` is the **presenter hook**: owns form state, local UI state, navigation, and UI side effects, and calls server hooks from `src/hooks/<domain>/`. Never import `apiClient`, `webAuthClient`, or `adminAuthClient` directly in presenter hooks.
   - `src/hooks/<domain>/use*.ts` may import only from `@tanstack/react-query`, `@vibe-kit/shared`, `hono/client` (types), `../../lib/*`, and sibling domain files — never import from `pages/`, `routes/`, or `@tanstack/react-router`.

2. **TanStack Router & codegen discipline**
   - Keep `src/routes/` files thin and routing-only (`createFileRoute`, `beforeLoad`, `redirect`, `component`).
   - Never hand-edit `src/routeTree.gen.ts`; let `tsr generate` (via `typecheck` or `dev`) maintain it.

3. **Page folder convention (`src/pages/<feature>/`)**
   - Use lowercase kebab-case folder names (`src/pages/<feature>/`) and PascalCase page files:
     - `index.ts` — barrel exporting the page component, presenter hook, and public types
     - `<Page>.tsx` — render-only UI component
     - `<Page>.hook.ts` — presenter hook (`use<Page>`)
     - Additional sub-components/helpers in the same folder when needed

4. **Single-use-case server hooks (`src/hooks/<domain>/`)**
   - Create one hook per server/auth operation (e.g., `useEmailSignIn`, `useGetNotes`, `useCreateNote`) built on TanStack Query (`useQuery` / `useMutation`).
   - Do **not** trigger navigation, `form.reset()`, or UI side effects inside `src/hooks/`. Data-layer cache invalidation (`queryClient.invalidateQueries`) belongs in mutation hooks; UI side effects belong in presenter hooks via `mutate(vars, { onSuccess })`.
   - Always throw an `Error` when `!res.ok` or when Better Auth returns `{ error }` so TanStack Query populates `error` and `isError` cleanly.
   - Centralize domain query keys in `src/hooks/<domain>/queryKeys.ts` and domain types in `src/hooks/<domain>/<domain>.types.ts`.

5. **Reusable RHF form fields & shared Zod validation**
   - Always use `FormInput`, `FormTextarea`, `ControlledField`, or `FormField` from `@vibe-kit/ui-kit` instead of hand-writing `div > Label + Input + FieldError` wrappers.
   - Define/reuse Zod validation schemas in `packages/shared/src/schemas/` and wire them via `zodResolver` in `<Page>.hook.ts`, passing `control` into the form field components.

6. **Co-located unit tests & verification**
   - Place unit tests at the **same directory level** as implementation files (`<File>.test.ts` / `<File>.test.tsx`) using Vitest + React Testing Library and helpers from `src/test/test-utils.tsx`.
   - Test presenter hooks through public RHF APIs (`useController`), never private internals like `_formValues`.
   - Before finishing any change in `apps/web` or `apps/admin`, verify `test`, `typecheck`, `build`, and `biome check apps/<app>` (plus `tsc --noEmit` in `packages/ui-kit` if UI primitives changed).
