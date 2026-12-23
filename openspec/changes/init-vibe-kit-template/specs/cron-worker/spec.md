# Spec Delta

## Purpose

Executes scheduled and manually triggered background maintenance tasks on Bun with direct PostgreSQL access via `@vibe-kit/db` and auditable run history.

## ADDED Requirements

### Requirement: Dual-mode job execution
The `apps/cron` worker SHALL support both a long-running `croner` scheduler mode for registered jobs and a one-shot CLI trigger (`bun run job <name>`) that executes a single named job and exits with status `0` on success or non-zero on failure or unknown job name.

#### Scenario: Running a registered job via CLI
- **WHEN** an operator executes `bun run job cleanup-expired-sessions`
- **THEN** the job executes once, writes its execution record to `cron_runs`, and exits with code `0`

#### Scenario: Requesting an unknown job name
- **WHEN** an operator executes `bun run job does-not-exist`
- **THEN** the worker prints the available job names and exits with a non-zero status code

#### Scenario: Graceful scheduler shutdown
- **WHEN** the running scheduler process receives `SIGINT` or `SIGTERM`
- **THEN** scheduled triggers stop firing new runs and the process closes its database connection before exiting

### Requirement: Expired session cleanup with audit logging
The `cleanup-expired-sessions` job SHALL delete expired rows from both `sessions` and `admin_sessions` directly through `@vibe-kit/db` and record execution status, start/completion timestamps, duration, summary metrics (deleted counts), and any error message in `cron_runs`.

#### Scenario: Cleaning up expired sessions while preserving active ones
- **WHEN** `cleanup-expired-sessions` runs with both expired and active rows in `sessions` and `admin_sessions`
- **THEN** only rows whose `expires_at` is in the past are deleted, active sessions remain intact, and a `success` row is appended to `cron_runs` containing the deleted counts

#### Scenario: Recording job failure
- **WHEN** a job throws an unhandled error during execution
- **THEN** the runner records a `failed` row in `cron_runs` with the error message and completion timestamp
