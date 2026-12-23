# Spec Delta

## Purpose

Delivers consistent reusable React UI primitives in `@vibe-kit/ui-kit`, working authenticated web and admin single-page applications, and a lightweight standalone Astro landing site.

## ADDED Requirements

### Requirement: Shared Tailwind v4 UI kit package
The `@vibe-kit/ui-kit` package SHALL expose styled `shadcn/ui`-based React components and design tokens directly as workspace source for Tailwind CSS v4 JIT scanning, with `shadcn` CLI configuration scoped inside `packages/ui-kit`.

#### Scenario: Both web and admin consume shared components
- **WHEN** `apps/web` and `apps/admin` import components and theme styles from `@vibe-kit/ui-kit`
- **THEN** both Vite builds emit all Tailwind classes used inside `@vibe-kit/ui-kit` without requiring a separate pre-build step for the UI package

### Requirement: Web SPA authentication and notes workflow
The `apps/web` application SHALL use React, Vite (with `/api` dev proxy), file-based TanStack Router, TanStack Query, `react-hook-form` with `@vibe-kit/shared` Zod resolvers, and Hono RPC to provide public email+password signup/login and protected notes CRUD views.

#### Scenario: Unauthenticated access redirects to login
- **WHEN** an unauthenticated visitor navigates to a protected notes route in `apps/web`
- **THEN** the router redirects them to the login page

#### Scenario: Creating and editing a note with validation
- **WHEN** a signed-in web user submits the note form with invalid input
- **THEN** inline validation messages appear without calling the API; submitting valid input persists via the Hono RPC API call and updates the cached list via TanStack Query

### Requirement: Admin SPA login-only dashboard
The `apps/admin` application SHALL use React, Vite (with `/api` dev proxy), file-based TanStack Router, TanStack Query, `react-hook-form` with Zod, and Hono RPC to provide an email+password login view (with no public signup UI or link) and protected views showing summary metrics, web users, and cron execution logs.

#### Scenario: Admin views users and cron run history
- **WHEN** a seeded admin signs in through `apps/admin`
- **THEN** the dashboard displays summary counts, the list of registered web users, and recent `cron_runs` entries with status and timing

#### Scenario: No public admin signup interface
- **WHEN** an unauthenticated visitor opens `apps/admin`
- **THEN** only the sign-in screen is available with no registration link or route

### Requirement: Standalone Astro landing application
The `apps/landing` application SHALL be built with Astro and Tailwind CSS v4 without depending on `@vibe-kit/ui-kit`, presenting a starter landing page with navigation/CTA links pointing to the configured web app URL.

#### Scenario: Building landing independently
- **WHEN** `apps/landing` is built
- **THEN** Astro outputs static HTML/CSS/asset files with zero runtime dependencies on `@vibe-kit/ui-kit`, `apps/api`, or `@vibe-kit/db`
