# OpsPulse Architecture

## System Overview

OpsPulse is structured as a modular MERN monolith using npm workspaces (`client/` and `server/`).

- **Frontend (`client/`)**: React 19 + Vite, Tailwind CSS, React Router, TanStack Query, React Hook Form + Zod, Recharts, and Lucide React.
- **Backend (`server/`)**: Node.js + Express.js REST API (`/api/v1`), Mongoose ODM for MongoDB, JWT authentication via HTTP-only cookies, `node-cron` background monitoring engine, and Pino structured logging.

## Backend Layering

- `routes/`: Express route definitions and middleware binding.
- `middleware/`: Authentication (`requireAuth`), Zod validation (`validate`), rate limiting, and centralized error handling.
- `validators/`: Strict Zod schemas for request bodies, path params, and query parameters.
- `controllers/`: HTTP request/response handling.
- `services/`: Business logic (monitoring engine, consecutive failure evaluation, incident lifecycle, activity logging).
- `repositories/`: MongoDB aggregation pipelines for dashboard and service-level analytics.
- `models/`: Mongoose schemas, indexes, and TTL retention rules.
- `jobs/`: Background `node-cron` scheduler for due services.

## Database Entity-Relationship Diagram

```mermaid
erDiagram
    User ||--o{ Service : owns
    User ||--o{ HealthCheck : owns
    User ||--o{ Incident : owns
    User ||--o{ ActivityLog : owns
    Service ||--o{ HealthCheck : records
    Service ||--o{ Incident : triggers

    User {
        ObjectId _id PK
        string name
        string email UK
        string passwordHash
        date createdAt
        date updatedAt
    }

    Service {
        ObjectId _id PK
        ObjectId ownerId FK
        string name
        string url
        string category
        number intervalSeconds
        number timeoutMs
        number expectedStatus
        number latencyWarningMs
        boolean monitoringEnabled
        string currentHealth
        number consecutiveFailures
        date lastCheckedAt
        date nextCheckAt
    }

    HealthCheck {
        ObjectId _id PK
        ObjectId ownerId FK
        ObjectId serviceId FK
        number statusCode
        number latencyMs
        boolean success
        boolean isDegraded
        string errorType
        string source
        date checkedAt
    }

    Incident {
        ObjectId _id PK
        ObjectId ownerId FK
        ObjectId serviceId FK
        string title
        string severity
        string status
        string source
        date startedAt
        date acknowledgedAt
        date resolvedAt
        array timeline
    }

    ActivityLog {
        ObjectId _id PK
        ObjectId ownerId FK
        string eventType
        string entityType
        ObjectId entityId
        string entityName
        string description
        date createdAt
    }
```

## Automated Monitoring Engine Rules

1. **Scheduler Polling**: Every `MONITOR_TICK_INTERVAL_SECONDS` (default 15s), `node-cron` queries services where `monitoringEnabled: true` and `nextCheckAt <= now`, processing them with a bounded concurrency limit (`MONITOR_CONCURRENCY_LIMIT`, default 5).
2. **Overlap Prevention**: An in-memory `Set` (`activeServiceChecks`) prevents concurrent overlapping checks for the same service.
3. **Health Evaluation (`evaluateHealthTransition`)**:
   - **Failed check**: Increments `consecutiveFailures`. If `consecutiveFailures >= 3`, transitions `currentHealth` to `down`; otherwise `degraded`.
   - **Successful check**: Resets `consecutiveFailures` to `0`. If `latencyMs > latencyWarningMs`, transitions to `degraded`; otherwise `operational`.
4. **Automatic Incident Lifecycle**:
   - Transitioning to `down` creates an `automatic` `critical` incident. A partial unique index on `{ serviceId, source }` (for active `open` / `investigating` automatic incidents) prevents duplicate active outage incidents.
   - A successful recovery check on a `down` service automatically resolves the active `automatic` outage incident and appends a resolution entry to its timeline.

## SSRF & Outbound Request Security

Before any outbound HTTP/HTTPS check:
1. Protocol is restricted to `http:` or `https:`.
2. Embedded credentials (`user:pass@`) are rejected.
3. Hostnames (`localhost`, `*.local`, `*.internal`, `169.254.169.254`) and private/loopback/link-local/reserved IPv4 & IPv6 ranges are blocked.
4. DNS is resolved via `dns.lookup(..., { all: true })` and every resolved IP is validated.
5. The HTTP/HTTPS socket `lookup` option is pinned to the pre-validated IP address to prevent DNS rebinding.
6. Redirects are followed manually (max 5 hops), re-validating every redirect target.
7. Response bodies are bounded by `MONITOR_MAX_RESPONSE_BYTES` (default 1 MB) and timeouts are strictly enforced.
