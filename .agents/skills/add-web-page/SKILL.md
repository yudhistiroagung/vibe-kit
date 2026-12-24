---
name: add-web-page
description: >-
  Step-by-step runbook for adding a new page, feature, form, or server hook to apps/web or
  apps/admin following the routes -> pages -> hooks -> lib architecture, render-only UI +
  presenter hook split, single-use-case TanStack Query hooks, @vibe-kit/ui-kit RHF form
  primitives, and co-located Vitest + React Testing Library tests.
  Use whenever the user asks to add a new page, route, screen, form, or frontend feature in
  apps/web or apps/admin.
---

# Add a Page or Feature in `apps/web` or `apps/admin`

Follow this exact sequence in the target SPA (`<app>` = `apps/web` or `apps/admin`) so routing, page presentation, TanStack Query hooks, form components, and co-located tests stay consistent. Refer to [`apps/web/ARCHITECTURE.md`](../../../apps/web/ARCHITECTURE.md) for canonical conventions and [`apps/admin/ARCHITECTURE.md`](../../../apps/admin/ARCHITECTURE.md) for admin-specific details (`adminAuthClient` vs `webAuthClient`, port `5174`, admin endpoints).

## Step 1 — Shared Zod Schemas (`packages/shared`)

If the page submits form input or validates query/payload data:
1. Reuse existing schemas from `@vibe-kit/shared`, or add new schemas and inferred types in `packages/shared/src/schemas/<domain>.ts` and export them from `packages/shared/src/index.ts`.

## Step 2 — Single-Use-Case Server Hooks (`<app>/src/hooks/<domain>/`)

If the feature talks to the API (`apiClient`) or Better Auth (`webAuthClient` in `apps/web`, `adminAuthClient` in `apps/admin`):
1. Create or extend `<app>/src/hooks/<domain>/`:
   - `queryKeys.ts` — query key factory (e.g., `export const <domain>QueryKeys = { all: ['<domain>'] as const };`).
   - `<domain>.types.ts` — domain response and mutation variable types.
   - One file per use-case: `useGet<Resources>.ts`, `useCreate<Resource>.ts`, `useUpdate<Resource>.ts`, `useDelete<Resource>.ts`, etc.
   - `index.ts` — barrel exporting all hooks, keys, and types (also re-export the domain from `<app>/src/hooks/index.ts` if it is a new domain folder).
2. Rules inside each hook:
   - Use `useQuery` or `useMutation` from `@tanstack/react-query`.
   - Always check `!res.ok` (Hono RPC) or `if (error)` (Better Auth) and `throw new Error(...)`.
   - Invalidate relevant `queryKeys` inside mutation `onSuccess` when server data changes.
   - **No routing or UI side effects** (never import `useNavigate`, `form.reset`, or UI components).

## Step 3 — Page Presenter Hook (`<app>/src/pages/<feature>/<Page>.hook.ts`)

Create `<app>/src/pages/<feature>/<Page>.hook.ts` exporting `use<Page>()`:
1. Set up `useForm<InputType>({ resolver: zodResolver(schema), defaultValues: ... })` for forms.
2. Call the required hooks from `../../hooks/<domain>`.
3. Handle UI orchestration here: `useNavigate()`, local UI state (e.g., selected/editing item), resetting forms, clearing stale mutation errors, and triggering navigation inside `mutation.mutate(values, { onSuccess: () => { ... } })`.
4. Return a clean, flat view-model for the UI component (e.g., `control: form.control`, `handleSubmit: form.handleSubmit(onSubmit)`, `isSubmitting`, `serverError`, domain data, and action callbacks).

## Step 4 — Render-Only Page Component & Barrel (`<app>/src/pages/<feature>/`)

1. Create `<app>/src/pages/<feature>/<Page>.tsx` exporting `export function <Page>()`:
   - Call `use<Page>()` and render JSX only — no `useState`, `useEffect`, `useForm`, `useQuery`, `useMutation`, `useNavigate`, or client imports.
   - Build forms using `@vibe-kit/ui-kit` RHF primitives:
     - `<FormInput control={control} name="..." label="..." ... />`
     - `<FormTextarea control={control} name="..." label="..." ... />`
     - `<ControlledField control={control} name="..." label="..." render={...} />` for custom inputs (selects, switches, date pickers).
   - If the page needs reusable custom form primitives across apps, add them to `packages/ui-kit/src/components/ui/` and export from `packages/ui-kit/src/index.ts`.
2. Create `<app>/src/pages/<feature>/index.ts`:
   ```ts
   export { <Page> } from './<Page>';
   export { use<Page> } from './<Page>.hook';
   ```

## Step 5 — Route File (`<app>/src/routes/<path>.tsx`)

Create a thin routing-only file in `<app>/src/routes/`:

- For **protected pages**, place the route inside `<app>/src/routes/_authenticated/<path>.tsx` so it automatically inherits the cached session guard (`sessionQueryOptions` via `context.queryClient.query`) from `_authenticated.tsx`:

```tsx
import { createFileRoute } from '@tanstack/react-router';
import { <Page> } from '../../pages/<feature>';

export const Route = createFileRoute('/_authenticated/<path>')({
  component: <Page>,
});
```

- For **public pages**, place the route directly in `<app>/src/routes/<path>.tsx`. If a public route needs to check the session (e.g. redirect if already signed in), reuse `context.queryClient.query(sessionQueryOptions)` from `../hooks/auth`.

- Never hand-edit `<app>/src/routeTree.gen.ts` — running `typecheck` regenerates it automatically via `tsr generate`.

## Step 6 — Co-Located Unit Tests (Same Directory Level)

Add same-level `.test.ts` / `.test.tsx` files using Vitest, React Testing Library, and `src/test/test-utils.tsx`:
1. **Server hooks** (`<app>/src/hooks/<domain>/use<Action>.test.ts`):
   - Mock `apiClient` or `webAuthClient` / `adminAuthClient` with `vi.mock`.
   - Use `renderHook(..., { wrapper: createQueryWrapper() })`.
   - Cover success payload, request arguments, and error throwing.
2. **Presenter hook** (`<app>/src/pages/<feature>/<Page>.hook.test.ts`):
   - Drive form fields via public RHF `useController` inside a small test harness hook (never touch RHF `_formValues`).
   - Verify submission calls, navigation on success, error exposure, and state resets.
3. **Page UI** (`<app>/src/pages/<feature>/<Page>.test.tsx`):
   - Render with `renderWithQueryClient(<Page />)` and mock `@tanstack/react-router` (`Link`, `useNavigate`).
   - Use `userEvent.setup()` and accessible queries (`getByRole`, `getByLabelText`, `findByText`).
   - Cover validation errors, loading/empty/error states, happy-path submit, and server error alerts.

## Step 7 — Verify Everything

Run all checks before completing the task:

```bash
# In apps/web or apps/admin
bun run test
bun run typecheck
bun run build

# From repo root
bunx biome check <app>
```

If you also added or modified shared schemas or UI components, run `typecheck` and `biome check` on `packages/shared` and `packages/ui-kit` as well.
