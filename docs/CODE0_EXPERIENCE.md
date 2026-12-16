# Code0 Integration Experience

## Environment Verification

Before implementation, the local IDE environment was inspected:
- Installed VS Code binary: `/usr/bin/code` (Code - OSS with Open-VSX marketplace).
- Checked installed extensions via `code --list-extensions`: `frigga.code0` was not installed.
- Attempted installation via `code --install-extension frigga.code0`:
  - **Observed Result**: `Extension 'frigga.code0' not found. Failed Installing Extensions: frigga.code0`
- Because `frigga.code0` is published on the Microsoft Visual Studio Marketplace and is not available in the local Code - OSS registry (and cannot be driven programmatically from this headless agent session), the five Code0 review/debugging activities below are **pending** manual execution by the developer in official Microsoft VS Code with `frigga.code0` installed and authenticated.

---

## Pending Code0 Activities & Ready-to-Use Prompts

### 1. Reviewing Application Architecture and Mongoose Schemas
- **Status**: Pending manual execution in VS Code with Code0.
- **Files to attach**: `server/src/models/Service.js`, `server/src/models/HealthCheck.js`, `server/src/models/Incident.js`, `docs/ARCHITECTURE.md`
- **Prompt for Code0**:
  > Review the Mongoose schemas and compound indexes in `Service.js`, `HealthCheck.js`, and `Incident.js`. Verify whether the TTL index on `HealthCheck.checkedAt`, the scheduler index `{ monitoringEnabled: 1, nextCheckAt: 1 }`, and the partial unique index preventing duplicate active automatic incidents on `Incident` have any edge cases or query performance gaps.

### 2. Reviewing REST API Implementation and Validation
- **Status**: Pending manual execution in VS Code with Code0.
- **Files to attach**: `server/src/routes/service.routes.js`, `server/src/validators/service.validator.js`, `server/src/utils/ssrf.js`
- **Prompt for Code0**:
  > Audit `service.routes.js`, `service.validator.js`, and `ssrf.js` for mass-assignment risks, Zod validation gaps, and SSRF bypass vectors (including IPv4-mapped IPv6 addresses, DNS rebinding, and redirect handling).

### 3. Reviewing the Monitoring Engine and Failure-Handling Logic
- **Status**: Pending manual execution in VS Code with Code0.
- **Files to attach**: `server/src/services/monitor.service.js`, `server/src/jobs/monitor.job.js`
- **Prompt for Code0**:
  > Review `evaluateHealthTransition` and `runServiceCheck` in `monitor.service.js` and `runMonitorTick` in `monitor.job.js`. Verify consecutive failure counting, overlap locking, automatic incident creation/resolution, and error isolation when one endpoint times out or fails DNS resolution.

### 4. Debugging or Refactoring an Identified Implementation Issue
- **Status**: Pending manual execution in VS Code with Code0.
- **Files to attach**: `server/src/repositories/analytics.repository.js`, `server/src/services/incident.service.js`
- **Prompt for Code0**:
  > Review `getDashboardSummary` and `getDashboardAnalytics` in `analytics.repository.js`. Check how empty check sets are handled so missing monitoring data is never counted as 100% uptime, and suggest any refactoring to simplify the aggregation pipelines.

### 5. Generating or Reviewing Automated Test Cases
- **Status**: Pending manual execution in VS Code with Code0.
- **Files to attach**: `server/tests/integration/api.test.js`, `server/tests/unit/monitor.test.js`, `server/tests/unit/ssrf.test.js`
- **Prompt for Code0**:
  > Review the Vitest + Supertest integration tests in `server/tests/integration/api.test.js` and unit tests in `server/tests/unit/`. Identify any missing edge cases around cross-user authorization, rate limiting, or incident state transitions and generate additional test cases.
