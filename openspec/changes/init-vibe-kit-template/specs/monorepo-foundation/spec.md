# Spec Delta

## Purpose

Provides a consistent Bun and Turborepo monorepo workspace with shared TypeScript, formatting, linting, validation schemas, and environment configuration across all `vibe-kit` apps and packages.

## ADDED Requirements

### Requirement: Workspace package resolution and task orchestration
The repository SHALL define a Bun workspace covering `apps/*` and `packages/*` with internal packages scoped under `@vibe-kit/*`, orchestrated by Turborepo tasks (`dev`, `build`, `typecheck`, `lint`, `format`).

#### Scenario: Running monorepo build pipeline
- **WHEN** a developer runs `bun run build` from the repository root
- **THEN** Turborepo executes package and app build tasks in dependency order and fails if any workspace build fails

#### Scenario: Running monorepo typecheck
- **WHEN** a developer runs `bun run typecheck` from the repository root
- **THEN** every workspace package and app is checked against strict TypeScript rules extending the shared root configuration

### Requirement: Unified formatting and linting
The repository SHALL provide a single root Biome configuration governing formatting and linting for TypeScript, TSX, JSON, and CSS files across workspaces without conflicting per-app linter configs.

#### Scenario: Checking formatting and lint rules
- **WHEN** a developer runs `bun run lint` from the repository root
- **THEN** Biome validates all eligible workspace files against the root ruleset and exits non-zero on violations

#### Scenario: Handling Astro templates cleanly
- **WHEN** Biome runs across `apps/landing`
- **THEN** Astro files do not produce false parse errors while TypeScript and CSS files remain covered by the workspace checks

### Requirement: Shared validation schemas and environment parsing
The `@vibe-kit/shared` package SHALL export reusable Zod schemas for domain payloads (such as notes CRUD and pagination/query filters), inferred TypeScript types, and typed environment variable parsing helpers.

#### Scenario: Validating note creation input
- **WHEN** a consumer validates a note payload with the shared schema
- **THEN** valid titles/content pass with trimmed output and missing or oversized fields return structured validation errors

#### Scenario: Detecting missing required environment variables
- **WHEN** a service parses its environment through the shared helper with a required variable missing or malformed
- **THEN** validation fails immediately with an error naming the invalid variable rather than starting with an undefined value
