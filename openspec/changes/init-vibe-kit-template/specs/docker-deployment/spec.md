# Spec Delta

## Purpose

Standardizes local development infrastructure and reproducible multi-stage production container builds for every app in the monorepo.

## ADDED Requirements

### Requirement: Local development database compose stack
The repository SHALL include a root `docker-compose.yml` providing PostgreSQL 17 with a persistent named volume, port mapping, environment defaults matching `.env.example`, and a `pg_isready` healthcheck.

#### Scenario: Starting local database
- **WHEN** a developer runs `docker compose up -d`
- **THEN** PostgreSQL 17 starts, persists data across container restarts, and reports `healthy` via its healthcheck

### Requirement: Production multi-stage Dockerfiles per app
Each of the five apps (`api`, `cron`, `web`, `admin`, `landing`) SHALL include a multi-stage `Dockerfile` using `turbo prune <app> --docker` to minimize build context and runtime image contents.

#### Scenario: Runtime image selection
- **WHEN** production images are built for the five apps
- **THEN** `apps/api` and `apps/cron` run on `oven/bun` images, while `apps/web`, `apps/admin`, and `apps/landing` serve static build outputs from `nginx:alpine`

#### Scenario: SPA client-side route fallback
- **WHEN** a user refreshes a deep client-side route (such as `/notes` or `/login`) served by the `apps/web` or `apps/admin` nginx container
- **THEN** nginx serves `index.html` with HTTP `200` rather than HTTP `404`

### Requirement: Full-stack production compose and environment template
The repository SHALL provide a `docker-compose.prod.yml` capable of building and orchestrating PostgreSQL 17 alongside all five application containers, plus a root `.env.example` documenting all required and optional environment variables for local dev and production without real secrets.

#### Scenario: Documented environment variables
- **WHEN** a developer inspects `.env.example`
- **THEN** variables for PostgreSQL, `BETTER_AUTH_SECRET`, `ADMIN_AUTH_SECRET`, `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, `CORS_ORIGINS`, `COOKIE_DOMAIN`, app URLs, and cron schedule are clearly documented with placeholder values
