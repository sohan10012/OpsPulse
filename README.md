# OpsPulse — Cloud Incident & Service Monitoring Dashboard

OpsPulse is a full-stack MERN application built for engineering teams to monitor HTTP/HTTPS service availability, measure response latency, calculate observed check-based uptime, detect consecutive failures, and manage operational incidents.

## Problem Statement & Objectives

Small engineering teams often lack a centralized, lightweight platform to track service availability, detect outages without false alarms, and manage incident lifecycles. OpsPulse addresses this with:
- Real outbound HTTP/HTTPS health checks protected against SSRF and DNS rebinding.
- Deterministic consecutive-failure detection (`degraded` on 1st/2nd failure or high latency, `down` after 3 consecutive failures).
- Automatic incident creation and recovery resolution, alongside manual incident triage and audit timelines.

## Key Features

- **Authentication & Data Isolation**: Cookie-based JWT sessions (`httpOnly`), `bcryptjs` password hashing, and strict per-user `ownerId` isolation across services, checks, incidents, and activity logs.
- **Service Management**: Register, edit, pause/resume, search, filter, sort, and delete HTTP/HTTPS endpoints, plus trigger rate-limited manual checks.
- **Automated Monitoring Engine**: `node-cron` background scheduler with bounded concurrency, per-service overlap locking, consecutive failure evaluation, and automatic incident lifecycle management.
- **SSRF Protection**: Blocks non-HTTP(S) protocols, embedded credentials, loopback, private RFC 1918, link-local/cloud metadata (`169.254.169.254`), IPv4-mapped IPv6, site-local (`fec0::/10`), and NAT64 (`64:ff9b::/96`), with pre-validated DNS `lookup` pinning and redirect re-validation.
- **Incident Lifecycle**: Automatic and manual incidents with severity/status transitions, acknowledgment, investigation notes, resolution notes, and chronological timelines.
- **Analytics & Activity Logs**: MongoDB aggregation pipelines for observed uptime (excluding missing data), response time trends, MTTR, and an immutable reverse-chronological activity log.

## Technologies Used

- **Frontend**: React 19, Vite, Tailwind CSS, React Router, TanStack Query, React Hook Form, Zod, Recharts, Lucide React
- **Backend**: Node.js, Express.js, MongoDB, Mongoose, JWT (`httpOnly` cookies), `bcryptjs`, Zod, `node-cron`, Pino, Helmet, Swagger UI
- **Testing & DevOps**: Vitest, React Testing Library, Supertest, MongoDB Memory Server, Playwright, ESLint, Prettier, Docker & Docker Compose, GitHub Actions

## Application Architecture

OpsPulse is organized as a modular MERN monolith using npm workspaces:

```text
OpsPulse/
├── client/                  # React + Vite frontend
│   └── src/
│       ├── api/             # Fetch client & endpoint wrappers
│       ├── components/      # Reusable UI primitives, layout, Recharts
│       ├── features/        # Service & incident modals
│       ├── hooks/           # Auth & Toast providers
│       ├── pages/           # 10 application screens
│       └── routes/          # Protected & public-only routes
├── server/                  # Express + Mongoose backend
│   ├── scripts/             # Demo seed & in-memory demo server
│   ├── src/
│   │   ├── config/          # Env validation, DB, Pino logger, OpenAPI
│   │   ├── controllers/     # HTTP handlers
│   │   ├── jobs/            # node-cron monitoring scheduler
│   │   ├── middleware/      # Auth, Zod validation, rate limits, errors
│   │   ├── models/          # Mongoose schemas & indexes
│   │   ├── repositories/    # MongoDB aggregation pipelines
│   │   ├── routes/          # /api/v1 route definitions
│   │   ├── services/        # Business logic & monitoring engine
│   │   ├── utils/           # SSRF guard, HTTP client, AppError
│   │   └── validators/      # Zod schemas
│   └── tests/               # Unit & integration tests
├── e2e/                     # Playwright end-to-end tests
└── docs/                    # Architecture, API, Testing, Limitations, Code0
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the full Mermaid Entity-Relationship Diagram and monitoring engine rules, and [docs/API.md](docs/API.md) for the `/api/v1` REST API reference.

## Setup and Installation

### Prerequisites

- Node.js 20+ and npm 10+
- MongoDB (local instance, MongoDB Atlas, or Docker)

### Install Dependencies

```bash
cp .env.example .env
npm ci
```

## Running the Application

### Option 1: With a Running MongoDB Instance

```bash
npm run seed
npm run dev
```

### Option 2: Self-Contained In-Memory Demo Mode (No External MongoDB Required)

```bash
node server/scripts/start-demo-server.js
npm run dev --workspace=client
```

- **Frontend**: `http://localhost:5173`
- **Backend API**: `http://localhost:5000/api/v1`
- **Swagger UI**: `http://localhost:5000/api-docs`
- **Demo Account**: `demo@opspulse.dev` / `DemoPass123!` (seeded with clearly labelled `DEMO` / `simulated` records)

### Option 3: Docker Compose

```bash
docker compose up --build
```

## Testing & Verification

```bash
npm run lint          # ESLint check across client & server
npm run test:server   # Backend unit & integration tests (Vitest + Supertest + MongoMemoryServer)
npm run test:client   # Frontend component tests (Vitest + React Testing Library)
npm run test:e2e      # Playwright E2E tests (requires running server & client)
npm run build         # Production Vite build
```

## Screenshots

| Login | Overview Dashboard (Desktop) |
| --- | --- |
| ![Login](docs/screenshots/01-login-desktop.png) | ![Dashboard](docs/screenshots/02-dashboard-desktop.png) |

| Services Management | Incidents Management | Mobile Dashboard |
| --- | --- | --- |
| ![Services](docs/screenshots/03-services-desktop.png) | ![Incidents](docs/screenshots/04-incidents-desktop.png) | ![Mobile](docs/screenshots/05-dashboard-mobile.png) |

## AI Development Experience & Code0 Usage

Frigga Code0 (`frigga.code0`) was installed in official Microsoft VS Code and configured with OpenRouter (`Auto (free)`). One full architecture and database review was completed before the OpenRouter free-tier quota was exhausted; the remaining four Code0 activities are **Pending** quota reset or manual execution.

### Completed Code0 Activity

1. **Backend Architecture & Database Review (Completed via Code0, Validated & Implemented by Antigravity)**:
   - Code0 reviewed Mongoose schemas, indexes, and backend services, identifying 9 potential issues (Issues A–I).
   - Validated and implemented fixes for standalone-safe parent-last cascade deletion (`deleteService`), in-lock fresh state reads (`runServiceCheck`), `{ ownerId, serviceId, checkedAt }` compound indexing (`HealthCheck`), `ownerId` filtering on auto-incident lookup, `ACTIVITY_LOG_RETENTION_DAYS` TTL indexing (`ActivityLog`), and clearing `acknowledgedAt` when reopening resolved incidents to `open`.

### Pending Code0 Activities (OpenRouter Quota Exhausted)

2. **REST API & SSRF Validation Review**: Auditing `service.routes.js`, `service.validator.js`, and `ssrf.js` for mass assignment and SSRF bypass vectors.
3. **Monitoring Engine & Failure Handling Review**: Verifying consecutive failure counting, overlap locking, and automatic incident lifecycle in `monitor.service.js` and `monitor.job.js`.
4. **Analytics Aggregation Refactoring**: Reviewing `analytics.repository.js` handling of empty check sets and `N/A` uptime calculations.
5. **Automated Test Coverage Review**: Identifying edge cases in `server/tests/integration/api.test.js` and `server/tests/unit/`.

Full findings, validation decisions, and prompts are recorded in [docs/CODE0_EXPERIENCE.md](docs/CODE0_EXPERIENCE.md).

## Documentation & Limitations

- [Architecture & ER Diagram](docs/ARCHITECTURE.md)
- [REST API Reference](docs/API.md)
- [Testing Guide](docs/TESTING.md)
- [Known Limitations](docs/LIMITATIONS.md)
- [Code0 Integration Log](docs/CODE0_EXPERIENCE.md)

## License

Licensed under the [MIT License](LICENSE).
