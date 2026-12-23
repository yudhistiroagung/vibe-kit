# Spec Delta

## Purpose

Exposes the HTTP backend for web users and admin operators with isolated auth route mounts, runtime request validation, end-to-end typed Hono RPC contracts, and subdomain-compatible CORS and cookie handling.

## ADDED Requirements

### Requirement: Isolated authentication mounts and authorization guards
The API service SHALL mount `webAuth` at `/api/auth/*` and `adminAuth` at `/api/admin/auth/*`, protect `/api/v1/*` exclusively with `requireWebAuth`, and protect `/api/admin/*` (excluding `/api/admin/auth/*`) exclusively with `requireAdminAuth`.

#### Scenario: Web session rejected by admin endpoints
- **WHEN** a request carrying only a valid web session cookie calls an `/api/admin/*` data endpoint
- **THEN** the API responds with HTTP `401 Unauthorized`

#### Scenario: Admin session rejected by web endpoints
- **WHEN** a request carrying only a valid admin session cookie calls an `/api/v1/*` endpoint
- **THEN** the API responds with HTTP `401 Unauthorized`

#### Scenario: Health check accessibility
- **WHEN** an unauthenticated caller sends `GET /api/health`
- **THEN** the API responds with HTTP `200` and a JSON payload indicating service health (including database connectivity status)

### Requirement: Typed RPC contract and validated inputs
The API service SHALL validate request payloads and parameters with `@vibe-kit/shared` Zod schemas via `@hono/zod-validator` and export its chained route type (`AppType`) so `apps/web` and `apps/admin` can construct typed `hc<AppType>` clients without code generation.

#### Scenario: Invalid request payload returns structured error
- **WHEN** an authenticated web user submits an invalid note creation body to `POST /api/v1/notes`
- **THEN** the API responds with HTTP `400` and Zod validation details without inserting a database row

### Requirement: Web notes CRUD vertical slice
The API service SHALL provide authenticated endpoints under `/api/v1/notes` supporting listing, creating, updating, and deleting notes strictly scoped to the signed-in web user.

#### Scenario: Cross-user note isolation
- **WHEN** web user A attempts to update or delete a note owned by web user B
- **THEN** the API responds with HTTP `404 Not Found` and leaves user B's note unchanged

#### Scenario: Full CRUD lifecycle for owning user
- **WHEN** an authenticated web user creates, lists, updates, and deletes a note
- **THEN** each operation persists to PostgreSQL and returns the updated state reflected in subsequent reads

### Requirement: Admin dashboard endpoints
The API service SHALL provide admin-authenticated endpoints under `/api/admin/*` returning summary statistics (web user count, note count, recent cron run status), a paginated list of web users (excluding password hashes/secrets), and recent cron execution logs from `cron_runs`.

#### Scenario: Admin reads dashboard overview
- **WHEN** an authenticated admin calls the admin overview, users, and cron-runs endpoints
- **THEN** the API returns HTTP `200` with accurate counts, sanitized web user records, and recent `cron_runs` rows ordered newest first

### Requirement: Subdomain-ready CORS and cookie configuration
The API service SHALL configure CORS origins and Better Auth `trustedOrigins` from the `CORS_ORIGINS` environment variable with `credentials: true`, and enable cross-subdomain cookie attributes when `COOKIE_DOMAIN` is set.

#### Scenario: Request from allowed subdomain origin
- **WHEN** a browser sends a credentialed request from an origin listed in `CORS_ORIGINS`
- **THEN** the response includes matching `Access-Control-Allow-Origin` and `Access-Control-Allow-Credentials: true` headers

#### Scenario: Request from unlisted origin
- **WHEN** a browser sends a request from an origin not listed in `CORS_ORIGINS`
- **THEN** the API does not echo that origin in `Access-Control-Allow-Origin`
