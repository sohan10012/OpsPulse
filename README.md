# OpsPulse — Cloud Incident & Service Monitoring Dashboard

OpsPulse is a full-stack MERN application for monitoring HTTP/HTTPS service availability, measuring response latency, calculating observed uptime, detecting consecutive failures, and managing operational incidents.

## Tech Stack

- **Frontend**: React 19, Vite, Tailwind CSS, React Router, TanStack Query, React Hook Form, Zod, Recharts, Lucide React
- **Backend**: Node.js, Express.js, MongoDB, Mongoose, JWT (HTTP-only cookies), `bcryptjs`, Zod, `node-cron`, Pino, Swagger UI
- **Testing & Tooling**: Vitest, React Testing Library, Supertest, MongoDB Memory Server, Playwright, ESLint, Prettier, Docker & Docker Compose, GitHub Actions

## Key Features

- **Authentication & Data Isolation**: Cookie-based JWT sessions, `bcryptjs` password hashing, and strict per-user ownership filtering on all services, checks, incidents, and activity logs.
- **Service Management**: Register, edit, pause/resume, search, filter, sort, and delete HTTP/HTTPS endpoints, plus trigger immediate manual checks.
- **Automated Monitoring Engine**: `node-cron` background scheduler with concurrency limits, per-service overlap locking, consecutive failure detection (degraded on 1st/2nd failure or high latency, `down` after 3 consecutive failures), automatic critical incident creation without duplicates, and automatic resolution on recovery.
- **SSRF Protection**: Blocks non-HTTP(S) protocols, embedded credentials, loopback, private RFC 1918, link-local/cloud metadata (`169.254.169.254`), IPv4-mapped IPv6, and DNS rebinding via pre-validated socket `lookup` pinning and redirect re-validation.
- **Incident Lifecycle**: Automatic and manual incidents with severity/status transitions, acknowledgment, investigation notes, resolution notes, and chronological timelines.
- **Analytics & Activity Logs**: MongoDB aggregation pipelines for observed uptime (excluding missing data), response time trends, MTTR, and an immutable reverse-chronological activity log.

## Quick Start

### 1. Prerequisites

- Node.js 20+ and npm 10+
- MongoDB (local instance, MongoDB Atlas, or Docker)

### 2. Environment Setup

```bash
cp .env.example .env
npm install
```

### 3. Seed Demo Data & Run Locally

```bash
# With a running MongoDB instance:
npm run seed
npm run dev
```

Or run the self-contained in-memory demo server (no external MongoDB required):

```bash
node server/scripts/start-demo-server.js
npm run dev --workspace=client
```

- **Frontend**: `http://localhost:5173`
- **Backend API**: `http://localhost:5000/api/v1`
- **Swagger UI**: `http://localhost:5000/api-docs`
- **Demo Credentials**: `demo@opspulse.dev` / `DemoPass123!`

### 4. Docker Compose

```bash
docker compose up --build
```

## Testing & Verification

```bash
# Backend unit & integration tests (Vitest + Supertest + MongoDB Memory Server)
npm run test:server

# Frontend unit & component tests (Vitest + React Testing Library)
npm run test:client

# End-to-end tests (Playwright, requires running server & client)
npm run test:e2e

# Lint & production build
npm run lint
npm run build
```

## Code0 Integration Summary

Per the assessment requirements, the local IDE environment was inspected for `frigga.code0`. The local `code` CLI (Code - OSS) reported `Extension 'frigga.code0' not found` when attempting `code --install-extension frigga.code0`. Because `frigga.code0` could not be installed or operated programmatically in this environment, the 5 Code0 review/debugging prompts are documented as **pending** in [docs/CODE0_EXPERIENCE.md](docs/CODE0_EXPERIENCE.md) for manual execution in official Microsoft VS Code.

## Documentation

- [Architecture & ER Diagram](docs/ARCHITECTURE.md)
- [REST API Reference](docs/API.md)
- [Testing Guide](docs/TESTING.md)
- [Known Limitations](docs/LIMITATIONS.md)
- [Code0 Integration Log](docs/CODE0_EXPERIENCE.md)
