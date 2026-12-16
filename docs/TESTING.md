# OpsPulse Testing Guide

## Test Suites

1. **Backend Unit & Integration Tests (`server/tests/`)**:
   - **Unit (`unit/monitor.test.js`, `unit/ssrf.test.js`)**: Tests `evaluateHealthTransition`, consecutive failure thresholds, incident state transition validation, IPv4/IPv6 SSRF blocking, and Zod request validators.
   - **Integration (`integration/api.test.js`)**: Runs against an isolated `mongodb-memory-server` instance and `supertest`. Covers auth lifecycle, cross-user data isolation, 3-failure automatic incident generation & duplicate prevention, recovery auto-resolution, manual incident lifecycle, dashboard aggregations, and activity logging.
   - Command: `npm run test:server`

2. **Frontend Unit & Component Tests (`client/src/tests/`)**:
   - Uses Vitest, React Testing Library, and `jsdom`.
   - Covers formatters (`N/A` handling), status/severity badges, empty/error states with retry, and form validation on `LoginPage`.
   - Command: `npm run test:client`

3. **End-to-End Tests (`e2e/opspulse.spec.js`)**:
   - Uses Playwright against the live Express API and Vite frontend.
   - Covers demo login, dashboard rendering, creating a monitored service, opening a manual incident, and verifying activity logs.
   - Command: `npm run test:e2e`
