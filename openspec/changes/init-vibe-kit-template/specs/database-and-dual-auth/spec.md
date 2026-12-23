# Spec Delta

## Purpose

Manages PostgreSQL schema definitions, migrations, seeding, and strictly isolated dual authentication domains so web users and admin operators can never cross-authenticate or collide in the browser.

## ADDED Requirements

### Requirement: Relational schema and migration lifecycle
The `@vibe-kit/db` package SHALL define Drizzle ORM schemas for PostgreSQL 17 covering web auth (`users`, `sessions`, `accounts`, `verifications`), admin auth (`admin_users`, `admin_sessions`, `admin_accounts`, `admin_verifications`), and domain records (`notes`, `cron_runs`), with CLI scripts to generate/apply migrations or push schema changes.

#### Scenario: Pushing schema to a fresh database
- **WHEN** a developer runs the database push or migration command against an empty PostgreSQL 17 database
- **THEN** all ten tables, primary keys, unique constraints, and foreign keys are created without errors

#### Scenario: Referential ownership for notes
- **WHEN** a note record is inserted referencing a web `users.id`
- **THEN** the database enforces the foreign key against `users` and cascades deletion when the owning web user is removed

### Requirement: Strictly isolated web authentication pool
The web authentication configuration SHALL use email and password authentication backed exclusively by `users`, `sessions`, `accounts`, and `verifications`, allow public self-registration, and use a `web`-scoped session cookie prefix.

#### Scenario: Web user self-registration
- **WHEN** a new email and password are submitted to the web signup flow
- **THEN** a row is created in `users`, `accounts`, and `sessions` with no rows written to any `admin_*` table, and a `web`-prefixed session cookie is issued

### Requirement: Strictly isolated admin authentication pool
The admin authentication configuration SHALL use email and password authentication backed exclusively by `admin_users`, `admin_sessions`, `admin_accounts`, and `admin_verifications`, disable public self-registration, and use an `admin`-scoped session cookie prefix.

#### Scenario: Attempting public admin registration
- **WHEN** an unauthenticated caller attempts to register through the admin auth signup endpoint
- **THEN** the request is rejected and no row is created in `admin_users`

#### Scenario: Preventing cross-pool credential reuse
- **WHEN** a registered web user attempts to sign in through the admin login flow with their web credentials (and no matching `admin_users` record exists)
- **THEN** authentication fails and no admin session is created

#### Scenario: Concurrent web and admin sessions in one browser
- **WHEN** a user signs into both `apps/web` and `apps/admin` from the same browser
- **THEN** both sessions remain simultaneously active under distinct cookie names without overwriting one another

### Requirement: Idempotent initial admin seeding
The `@vibe-kit/db` package SHALL provide a seed script reading initial admin credentials from environment variables and creating the admin account via the admin auth credential hashing path.

#### Scenario: Running seed script repeatedly
- **WHEN** the seed script is executed twice with the same `SEED_ADMIN_EMAIL`
- **THEN** the first run creates the `admin_users` and `admin_accounts` records and the second run exits cleanly without duplicating records or throwing a unique-constraint error
