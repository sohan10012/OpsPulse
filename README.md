<div align="center">

# OpsPulse

**Cloud Incident & Service Monitoring Dashboard**

A self-contained MERN stack platform for monitoring HTTP/HTTPS service availability, measuring response latency, calculating observed check-based uptime, detecting consecutive failures, and managing operational incidents.

[![CI](https://github.com/sohan10012/OpsPulse/actions/workflows/ci.yml/badge.svg)](https://github.com/sohan10012/OpsPulse/actions/workflows/ci.yml)
![Tests](https://img.shields.io/badge/tests-25%2F25%20passing-10B981)
![ESLint](https://img.shields.io/badge/eslint-0%20errors%20%7C%200%20warnings-10B981)
![License](https://img.shields.io/badge/license-MIT-blue)
![Stack](https://img.shields.io/badge/stack-MERN%20(MongoDB%20%7C%20Express%20%7C%20React%2019%20%7C%20Node.js)-0F172A)

<br />

<img src="docs/screenshots/03-dashboard-desktop.png" alt="OpsPulse Infrastructure Overview Dashboard" width="100%" />

</div>

---

## Table of Contents

- [Project Overview](#project-overview)
- [Features and Functionality](#features-and-functionality)
- [Application Screenshots](#application-screenshots)
- [Technology Stack](#technology-stack)
- [Application Architecture](#application-architecture)
- [Database Design](#database-design)
- [API Documentation](#api-documentation)
- [Setup and Installation](#setup-and-installation)
- [Quick Demo Setup](#quick-demo-setup)
- [Testing and Quality Assurance](#testing-and-quality-assurance)
- [Frigga Code0 Development Experience](#frigga-code0-development-experience)
- [Known Limitations and Future Improvements](#known-limitations-and-future-improvements)
- [Author](#author)

---

## Project Overview

Modern applications rely on distributed APIs, authentication gateways, payment webhooks, and third-party integrations. Small engineering teams often lack a unified, lightweight control plane to track endpoint availability, distinguish transient hiccups from genuine outages, and coordinate incident response.

**OpsPulse** solves this by providing:
- **Deterministic Health Monitoring**: Periodically executes outbound HTTP/HTTPS checks with configurable intervals, timeouts, expected status codes, and latency warning thresholds.
- **Noise-Reduced Incident Detection**: Marks a service `degraded` on an initial failure or high latency, transitions to `down` only after **three consecutive failures**, opens a single automatic `critical` incident (preventing duplicate alerts), and auto-resolves it upon recovery.
- **Honest Observed Telemetry**: Calculates observed uptime strictly from completed checks within the selected time window (`24h`, `7d`, `30d`), never counting missing data as 100% uptime and displaying `N/A` when no checks exist.
- **Intended Users**: Site Reliability Engineers (SREs), backend developers, and small platform teams managing service reliability.

---

## Features and Functionality

### Implemented Features

- **Authentication & Authorization**: User registration, login, logout, profile updates, password changes (preventing password reuse), `bcryptjs` password hashing, and JWT sessions in `httpOnly` cookies.
- **User-Specific Data Isolation**: Strict `ownerId` scoping across all MongoDB queries for services, health checks, incidents, and activity logs.
- **Service Registration & Configuration**: Full CRUD for HTTP/HTTPS services with category, check interval (`15s–86400s`), timeout (`500ms–30000ms`), expected HTTP status, latency warning threshold, pause/resume toggle, search, filtering, sorting, and confirmation-guarded deletion.
- **Automated & Manual Health Checks**: `node-cron` background scheduler with bounded concurrency (`MONITOR_CONCURRENCY_LIMIT`), per-service overlap locking, and rate-limited manual check triggers (`POST /api/v1/services/:id/check`).
- **SSRF & DNS-Rebinding Protection**: Enforces `http:`/`https:` only, rejects embedded credentials, blocks loopback/private/link-local/cloud metadata (`169.254.169.254`)/IPv4-mapped IPv6/site-local/NAT64 ranges, pins socket connections to the pre-validated IP, re-validates redirects (up to 5 hops), and caps response body size (`1 MB`).
- **Consecutive Failure & Recovery Engine**: Deterministic state machine (`operational`, `degraded`, `down`, `paused`, `unknown`) with automatic incident creation on 3rd failure and automatic resolution on recovery.
- **Incident Management & Timeline**: Manual and automatic incidents with severity (`critical`, `high`, `medium`, `low`), status (`open`, `investigating`, `resolved`), acknowledgment, investigation notes, resolution notes, and chronological audit timelines.
- **Analytics & Activity Logs**: MongoDB aggregation pipelines for response time trends, uptime trends, service health distribution, incident severity distribution, MTTR, and a reverse-chronological activity log.
- **Responsive Dark-Mode Dashboard**: Built for Desktop (`1440px`), Laptop (`1280px`), Tablet (`768px`), and Mobile (`390px`) with loading skeletons, empty states, error retry states, and toast notifications.

### Future Enhancements (Not Yet Implemented)

- Account suspension/deactivation workflow (`User.status` field).
- Multi-instance distributed scheduler locking (e.g., Redis Redlock or MongoDB lease locks).
- Cursor-based pagination for high-volume historical collections.
- External alerting integrations (Slack, PagerDuty, email webhooks).

---

## Application Screenshots

### Infrastructure Overview & Performance Analytics (Desktop — 1440×900)

<img src="docs/screenshots/03-dashboard-desktop.png" alt="Overview Dashboard" width="100%" />

*Real-time KPI summary cards, time-range selector (`24h`/`7d`/`30d`), Recharts response time & observed uptime trends, service health & incident severity distributions, monitored services table, recent incidents, and recent activity.*

### Authentication & Service Management

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/01-login-desktop.png" alt="Login Screen" width="100%" /><br />
      <sub><strong>Sign In</strong> — Cookie-based JWT authentication with React Hook Form + Zod validation.</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/02-register-desktop.png" alt="Registration Screen" width="100%" /><br />
      <sub><strong>Registration</strong> — Operator onboarding with password confirmation and validation.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/04-services-desktop.png" alt="Services Management" width="100%" /><br />
      <sub><strong>Services Management</strong> — Search, filter by health/category, sort, trigger manual checks, pause/resume, edit, and delete.</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/05-add-service-modal.png" alt="Add Service Modal" width="100%" /><br />
      <sub><strong>Register Service Modal</strong> — Accessible dialog for configuring endpoint URL, interval, timeout, and thresholds.</sub>
    </td>
  </tr>
</table>

### Service Telemetry, Incident Lifecycle & Audit Logs

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/06-service-detail-desktop.png" alt="Service Details & Health Check History" width="100%" /><br />
      <sub><strong>Service Details & Check History</strong> — Per-service observed uptime, latency min/avg/max, historical charts, and paginated check log.</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/08-incident-detail-desktop.png" alt="Incident Details & Timeline" width="100%" /><br />
      <sub><strong>Incident Details & Timeline</strong> — Chronological audit trail, investigation notes, severity/status controls, and resolution workflow.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/07-incidents-desktop.png" alt="Incidents Management" width="100%" /><br />
      <sub><strong>Incidents Management</strong> — Filter by status, severity, and service; quick acknowledge and manual incident creation.</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/09-activity-logs-desktop.png" alt="Activity Logs" width="100%" /><br />
      <sub><strong>Activity Logs</strong> — Reverse-chronological operational audit trail with entity and event-type filters.</sub>
    </td>
  </tr>
</table>

### Account Settings & Mobile Responsiveness (390×844)

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/10-settings-desktop.png" alt="Account Settings" width="100%" /><br />
      <sub><strong>Account Settings</strong> — Operator profile and password management (enforces new ≠ current password).</sub>
    </td>
    <td width="25%" align="center">
      <img src="docs/screenshots/11-dashboard-mobile.png" alt="Mobile Dashboard" width="100%" /><br />
      <sub><strong>Mobile Dashboard</strong> — Responsive grid and drawer navigation at 390×844.</sub>
    </td>
    <td width="25%" align="center">
      <img src="docs/screenshots/12-services-mobile.png" alt="Mobile Services" width="100%" /><br />
      <sub><strong>Mobile Services</strong> — Touch-friendly filters and scrollable table at 390×844.</sub>
    </td>
  </tr>
</table>

---

## Technology Stack

| Layer | Technologies & Versions |
| --- | --- |
| **Frontend** | React `19.1`, Vite `7.3`, Tailwind CSS `4.1`, React Router `7.5`, TanStack Query `5.71`, React Hook Form `7.55`, Zod `3.24`, Recharts `2.15`, Lucide React `0.487` |
| **Backend** | Node.js `20+` (ES Modules), Express `4.21`, Pino `9.6` (`pino-http`), Swagger UI Express `5.0` |
| **Database** | MongoDB `7.0`, Mongoose `8.13` |
| **Authentication** | JSON Web Tokens (`jsonwebtoken` `9.0`) via `httpOnly` cookies, `bcryptjs` `3.0`, `cookie-parser` `1.4` |
| **Monitoring & Scheduling** | `node-cron` `3.0`, Node `http`/`https` with custom DNS-pinned `lookup` |
| **Validation & Security** | Zod `3.24`, Helmet `8.1`, CORS `2.8`, `express-rate-limit` `7.5` |
| **Testing** | Vitest `3.1`, Supertest `7.1`, MongoDB Memory Server `10.1`, React Testing Library `16.3`, Playwright `1.52` |
| **DevOps & CI/CD** | Docker & Docker Compose, Nginx `1.27`, GitHub Actions, ESLint `9.24`, Prettier `3.5` |

---

## Application Architecture

### 1. Overall MERN System Architecture

```mermaid
flowchart LR
    Browser["React 19 + Vite Client\n(TanStack Query, Recharts, RHF)"]
    API["Express.js REST API\n(/api/v1, Helmet, CORS, Rate Limit)"]
    Auth["JWT Cookie Auth\n& Zod Validators"]
    Services["Business Services\n(Service, Incident, Monitor, Activity)"]
    Repo["Analytics Repository\n(MongoDB Aggregations)"]
    Cron["node-cron Scheduler\n(Concurrency & Overlap Lock)"]
    SSRF["SSRF Guard & HTTP Client\n(DNS Pinning & Redirect Check)"]
    DB[("MongoDB\n(Mongoose Models & Indexes)")]
    Ext["Monitored HTTP/HTTPS\nEndpoints"]

    Browser -->|HTTP + httpOnly Cookie| API
    API --> Auth --> Services
    Services --> Repo --> DB
    Services --> DB
    Cron --> Services
    Services --> SSRF --> Ext
```

### 2. Automated Monitoring & Incident Lifecycle

```mermaid
stateDiagram-v2
    [*] --> Unknown: Service Created
    Unknown --> Operational: Check passes (latency <= threshold)
    Unknown --> Degraded: Check passes (latency > threshold) or 1st failure
    Operational --> Degraded: High latency or 1st failure
    Degraded --> Operational: Check passes (latency <= threshold, failures = 0)
    Degraded --> Down: 3 consecutive failures
    Down --> Down: Subsequent failure (no duplicate auto-incident)
    Down --> Operational: Recovery check passes (auto-resolves incident)
    Operational --> Paused: Monitoring paused
    Degraded --> Paused: Monitoring paused
    Down --> Paused: Monitoring paused
    Paused --> Unknown: Monitoring resumed
```

### 3. Authentication & Protected API Request Flow

```mermaid
sequenceDiagram
    participant U as User Browser
    participant R as Express Router
    participant M as requireAuth + validate
    participant C as Controller / Service
    participant DB as MongoDB

    U->>R: POST /api/v1/auth/login (email, password)
    R->>C: Validate with Zod & verify bcryptjs hash
    C->>U: 200 OK + Set-Cookie (httpOnly JWT)
    U->>R: GET /api/v1/services (with Cookie)
    R->>M: Verify JWT & load User, validate query params
    M->>C: Attach req.user
    C->>DB: Service.find({ ownerId: req.user._id, ... })
    DB-->>U: 200 OK { success: true, data: { items, pagination } }
```

### Repository Structure

```text
OpsPulse/
├── client/                  # React 19 + Vite frontend workspace
│   └── src/
│       ├── api/             # Fetch wrapper & typed endpoint clients
│       ├── components/      # UI primitives, AppLayout, Recharts wrappers
│       ├── features/        # ServiceFormModal, CreateIncidentModal
│       ├── hooks/           # AuthProvider, ToastProvider
│       ├── pages/           # 10 application pages
│       ├── routes/          # ProtectedRoute & PublicOnlyRoute
│       └── tests/           # Vitest + React Testing Library tests
├── server/                  # Express + Mongoose backend workspace
│   ├── scripts/             # seed.js & start-demo-server.js
│   ├── src/
│   │   ├── config/          # env.js (Zod), db.js, logger.js (Pino), openapi.js
│   │   ├── controllers/     # HTTP request handlers
│   │   ├── jobs/            # node-cron monitoring scheduler
│   │   ├── middleware/      # auth, validate, rateLimit, error (INVALID_JSON)
│   │   ├── models/          # User, Service, HealthCheck, Incident, ActivityLog
│   │   ├── repositories/    # MongoDB aggregation pipelines
│   │   ├── routes/          # /api/v1 route modules
│   │   ├── services/        # Business logic & monitoring engine
│   │   ├── utils/           # SSRF guard, HTTP client, AppError
│   │   └── validators/      # Zod request/query/param schemas
│   └── tests/               # Unit & Supertest + MongoMemoryServer integration tests
├── e2e/                     # Playwright end-to-end tests
├── docs/                    # ARCHITECTURE.md, API.md, TESTING.md, LIMITATIONS.md, CODE0_EXPERIENCE.md
├── .github/workflows/ci.yml # Automated lint, test, and build CI pipeline
├── docker-compose.yml       # Multi-container MongoDB, Server, and Client setup
└── DESIGN.md                # Design tokens validated with @google/design.md
```

---

## Database Design

OpsPulse uses five Mongoose collections (see [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the Mermaid ER diagram):

| Collection | Responsibility | Key Indexes & Retention |
| --- | --- | --- |
| `User` | Operator accounts (`name`, `email`, `passwordHash`) | Unique index on `email` |
| `Service` | Monitored endpoints, thresholds, current health & schedule | `{ ownerId: 1, name: 1 }`, `{ ownerId: 1, currentHealth: 1 }`, `{ monitoringEnabled: 1, nextCheckAt: 1 }` |
| `HealthCheck` | Historical check results (`statusCode`, `latencyMs`, `success`, `source`) | `{ ownerId: 1, serviceId: 1, checkedAt: -1 }`, `{ ownerId: 1, checkedAt: -1 }`, TTL on `checkedAt` (`HEALTHCHECK_RETENTION_DAYS`, default `30d`) |
| `Incident` | Automatic & manual incidents with embedded `timeline` | `{ ownerId: 1, status: 1, startedAt: -1 }`, `{ ownerId: 1, serviceId: 1, startedAt: -1 }`, Partial unique index `{ serviceId: 1, source: 1 }` where `source: 'automatic'` and `status` in `['open', 'investigating']` |
| `ActivityLog` | Immutable operational audit events | `{ ownerId: 1, createdAt: -1 }`, `{ ownerId: 1, eventType: 1, createdAt: -1 }`, TTL on `createdAt` (`ACTIVITY_LOG_RETENTION_DAYS`, default `90d`) |

- **Owner-Scoped Queries**: Every read, update, delete, and aggregation pipeline filters by `ownerId: req.user._id`.
- **Automatic Incident Deduplication**: Enforced at both application level and database level via the partial unique index on `Incident`.
- **Cascade Deletion Strategy**: To remain compatible with standalone MongoDB and `mongodb-memory-server` without requiring replica-set transactions, `deleteService` blocks deletion (`409 CHECK_IN_FLIGHT`) if a check is in flight, deletes child `HealthCheck` and `Incident` documents *before* removing the `Service`, and preserves `ActivityLog` audit history.

---

## API Documentation

All endpoints are served under `/api/v1` (interactive Swagger UI is available at `/api-docs` in non-production environments; full details in [docs/API.md](docs/API.md)).

| Method | Endpoint | Purpose | Auth |
| --- | --- | --- | --- |
| `POST` | `/auth/register` | Register account & issue `httpOnly` JWT cookie | Public |
| `POST` | `/auth/login` | Authenticate & issue `httpOnly` JWT cookie | Public |
| `POST` | `/auth/logout` | Clear session cookie | Public |
| `GET` | `/auth/me` | Fetch current authenticated user | Cookie |
| `GET` | `/services` | List services (search, filter, sort, paginate) | Cookie |
| `POST` | `/services` | Register a monitored HTTP/HTTPS service | Cookie |
| `GET` / `PATCH` / `DELETE` | `/services/:id` | Get, update, or cascade-delete a service | Cookie |
| `POST` | `/services/:id/check` | Trigger rate-limited immediate health check | Cookie |
| `PATCH` | `/services/:id/monitoring` | Enable or pause automated monitoring | Cookie |
| `GET` | `/services/:id/checks` | Paginated historical health checks | Cookie |
| `GET` | `/services/:id/analytics` | Per-service latency & observed uptime (`24h`/`7d`/`30d`) | Cookie |
| `GET` / `POST` | `/incidents` | List incidents (filtered) or open manual incident | Cookie |
| `GET` / `PATCH` | `/incidents/:id` | Fetch timeline or update severity/status | Cookie |
| `POST` | `/incidents/:id/acknowledge` | Acknowledge incident (`open` → `investigating`) | Cookie |
| `POST` | `/incidents/:id/notes` | Append investigation note to timeline | Cookie |
| `POST` | `/incidents/:id/resolve` | Resolve incident with optional resolution notes | Cookie |
| `GET` | `/dashboard/summary` | KPI summary (`24h`/`7d`/`30d`) | Cookie |
| `GET` | `/dashboard/analytics` | Chart time series & distributions (`24h`/`7d`/`30d`) | Cookie |
| `GET` | `/activity` | Reverse-chronological operational audit logs | Cookie |
| `PATCH` | `/account/profile` / `password` | Update operator name or password | Cookie |
| `GET` | `/health` / `/ready` | Liveness & MongoDB readiness probes | Public |

**Response Envelope**:
```json
// Success
{ "success": true, "data": { ... } }

// Error (e.g., 400 INVALID_JSON, 401 UNAUTHORIZED, 404 NOT_FOUND, 409 CHECK_IN_FLIGHT)
{ "success": false, "error": { "code": "INVALID_JSON", "message": "Request body contains invalid JSON" } }
```

---

## Setup and Installation

### Prerequisites

- **Node.js**: `20+` (verified on `22.x` in CI and `26.15.0` locally) and **npm** `10+`
- **MongoDB**: Local MongoDB `7.0`, MongoDB Atlas, or Docker (optional if using the built-in in-memory demo runner)

### Fresh Clone Installation

```bash
git clone https://github.com/sohan10012/OpsPulse.git
cd OpsPulse
cp .env.example .env
npm ci
```

### Running with MongoDB

```bash
npm run seed    # Optional: seed demo user & simulated services
npm run dev     # Starts Express API (port 5000) + Vite client (port 5173)
```

### Running with Docker Compose

```bash
docker compose config
docker compose up --build
```

---

## Quick Demo Setup

The fastest way to evaluate OpsPulse without installing or running an external MongoDB instance is the self-contained in-memory demo environment (uses `mongodb-memory-server` with clearly labelled `DEMO` / `simulated` records):

```bash
# Terminal 1 — Start Express API + Monitoring Scheduler (port 5000)
node server/scripts/start-demo-server.js
```

```bash
# Terminal 2 — Start React + Vite Frontend (port 5173)
npm run dev --workspace=client
```

- **Application URL**: `http://localhost:5173`
- **Swagger API Docs**: `http://localhost:5000/api-docs`
- **Local Demo Credentials**:
  - **Email**: `demo@opspulse.dev`
  - **Password**: `DemoPass123!`

---

## Testing and Quality Assurance

| Test / Check Category | Result | Scope |
| --- | --- | --- |
| **Backend (`npm run test:server`)** | **20 / 20 passed** | Unit (`ssrf.test.js` 6, `monitor.test.js` 7) + Integration (`api.test.js` 7 via `mongodb-memory-server` & Supertest) |
| **Frontend (`npm run test:client`)** | **4 / 4 passed** | Formatters, UI badges, Empty/Error states, LoginPage Zod validation |
| **End-to-End (`npm run test:e2e`)** | **1 / 1 passed** | Playwright browser flow: login, dashboard, create service, open incident, activity logs |
| **Total Automated Tests** | **25 / 25 passed** | 0 failed, 0 skipped |
| **ESLint (`npm run lint`)** | **0 errors, 0 warnings** | Full `client/` and `server/` workspaces |
| **Production Build (`npm run build`)** | **Passed** | `vite build` production bundle |
| **GitHub Actions CI** | **Passed** | Automated `npm ci`, lint, backend tests, frontend tests, and build on `main` |
| **Mutation Testing** | **Verified** | Temporary `>` → `>=` mutation in `evaluateHealthTransition` caught by latency boundary test |

### Commands

```bash
npm run lint          # ESLint across all workspaces
npm run test:server   # Backend unit & integration tests
npm run test:client   # Frontend component tests
npm run test:e2e      # Playwright E2E tests (requires running server & client)
npm run build         # Production frontend build
```

**Latency Threshold Mutation Test**: To verify that the new boundary test in `server/tests/unit/monitor.test.js` provides genuine regression protection, `latencyMs > latencyWarningMs` in `server/src/services/monitor.service.js` was temporarily mutated to `>=`. Running `monitor.test.js` immediately failed on the `1000 ms` boundary assertion (`expected 'operational'`, received `'degraded'`), confirming the test detects off-by-one regressions before `>` was restored.

---

## Frigga Code0 Development Experience

Frigga Code0 (`frigga.code0`) was installed in official Microsoft VS Code and configured with OpenRouter (`Auto (free)`). Five technical review activities were completed across **four genuine Code0 review sessions**. Code0 generated the architectural findings and recommendations; Antigravity performed independent technical validation, mutation/regression testing, and code implementation.

| # | Activity & Session | Code0 Contribution | Independent Verification & Decision | Final Outcome & Tests |
| --- | --- | --- | --- | --- |
| **1** | **Backend Architecture & Database Optimization** *(Session 1)* | Identified 9 potential issues (Issues A–I) across schemas, indexes, cascade deletion, and monitoring concurrency. | **Accepted** parent-last `deleteService` + in-flight `409` guard, `{ ownerId, serviceId, checkedAt }` index, in-lock `Service.findById` re-read, `ownerId` auto-incident scoping, 90d `ActivityLog` TTL, and clearing `acknowledgedAt` on reopen to `open`. **Rejected** stale-lock expiration & Redis; **deferred** cursor pagination. | Implemented all accepted fixes; verified with integration regression tests (`api.test.js` `7/7`). |
| **2** | **Authentication & Authorization Review** *(Session 2)* | Recommended `if (user.status !== 'active')` in `auth.middleware.js` (`403 ACCOUNT_SUSPENDED`). | **Rejected**: Verified `User.js` has no `status` field or suspension workflow; adding this check would evaluate `undefined !== 'active'` and lock out all existing users. | Preserved existing `requireAuth`; documented account suspension as a future enhancement. |
| **3** | **Monitoring Test Coverage & Boundary Analysis** *(Session 3)* | Flagged missing latency threshold boundary test (`1000 ms` vs `1001 ms`) in `monitor.test.js`. | **Accepted**: Verified `latencyMs > latencyWarningMs` in `monitor.service.js`, added boundary test, and confirmed via `>` → `>=` mutation test. | `monitor.test.js` passed (`7/7`). |
| **4** | **Input Validation & Security** *(Session 1 — Comprehensive Review)* | Flagged `O(N)` regex search in `listServices` and suggested evaluating MongoDB `$text` search. | Verified regex escaping, `max(100)` limit, and `ownerId` scoping. **Retained** substring regex because `$text` whole-word tokenization breaks partial URL/name matching. | Existing safeguards verified; scalability limit documented. |
| **5** | **Error Handling & API Reliability** *(Session 4)* | Proposed explicit `400 INVALID_JSON` handling in `error.middleware.js` for malformed JSON. | **Accepted**: Reproduced `{bad` on `POST /api/v1/auth/login`—`express.json()` returned `400` **but** `errorHandler` emitted `code: 'INTERNAL_ERROR'` and raw V8 `SyntaxError` text. | Added `INVALID_JSON` handler and regression test (`api.test.js` `7/7`). |

Full technical notes and prompts are recorded in [docs/CODE0_EXPERIENCE.md](docs/CODE0_EXPERIENCE.md).

---

## Known Limitations and Future Improvements

- **Single-Instance Monitoring Scheduler**: `node-cron` and the in-memory `activeServiceChecks` lock target a single backend instance; horizontal scaling requires distributed locking (documented in [docs/LIMITATIONS.md](docs/LIMITATIONS.md)).
- **Non-Transactional Cascade Deletion**: `deleteService` deletes child records before the parent `Service` to support standalone MongoDB without replica-set transactions.
- **Offset Pagination & Substring Regex**: Collection endpoints use validated offset pagination (`limit <= 100`) and owner-scoped escaped regex search; cursor pagination is a future scaling improvement.
- **Production Dependency Advisories**: `npm audit --omit=dev --json` reports 5 advisories (`mongoose@8`, `node-cron@3`, `zod@3`) whose fixes require semver-major upgrades (`mongoose@9`, `node-cron@4`, `zod@4`). Reachability mitigations and details are documented in [docs/LIMITATIONS.md](docs/LIMITATIONS.md).
- **Docker Runtime Verification**: `docker compose config` passed, while live `docker compose up --build` could not be executed in this environment because the host Docker daemon is inactive.

---

## Author

**SOHAN**
- GitHub: [@sohan10012](https://github.com/sohan10012)
- Repository: [https://github.com/sohan10012/OpsPulse](https://github.com/sohan10012/OpsPulse)

Licensed under the [MIT License](LICENSE).
