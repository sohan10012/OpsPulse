# Known Limitations & Architectural Trade-offs

1. **Single-Instance Monitoring Scheduler**:
   - The `node-cron` scheduler and `activeServiceChecks` in-memory lock are designed for a single backend instance.
   - Running multiple horizontal replicas of `server` without a distributed lock (e.g., Redis Redlock or MongoDB lease-based `findOneAndUpdate` locking) would cause duplicate scheduled checks across instances.

2. **Observed Check-Based Uptime vs. Continuous Availability**:
   - Observed uptime is calculated strictly as `(successful completed checks / total completed checks) * 100` within the selected time window (`24h`, `7d`, `30d`).
   - Missing check intervals (e.g., while a service is paused or before registration) are never counted as successful checks. When zero checks exist, the API returns `null` and the UI displays `N/A`.

3. **Monitoring Data Retention**:
   - `HealthCheck` documents are automatically expired by a MongoDB TTL index after `HEALTHCHECK_RETENTION_DAYS` (default: 30 days), so analytics queries beyond the retention window will reflect only retained checks.

4. **CSRF Defense**:
   - Authentication uses `httpOnly`, `sameSite: 'lax'` cookies combined with strict CORS origin enforcement (`CLIENT_URL`) and JSON `Content-Type` requirements on state-changing endpoints. If deploying across different top-level domains, explicit CSRF tokens or `sameSite: 'strict'` should be added.

5. **Simulated Demo Transport & External Endpoints**:
   - Demo services seeded by `server/scripts/seed.js` use `isSimulated: true` and `source: 'simulated'` so demonstrations do not depend on external internet endpoints or generate false production telemetry.
   - Genuine HTTP/HTTPS monitoring depends on outbound network reachability from the backend host and blocks private/loopback/link-local addresses via SSRF validation.

6. **Dependency Advisories**:
   - `npm audit --omit=dev` currently reports 5 advisories tied to `mongoose@8`, `node-cron@3`, and `zod@3` whose upstream fixes require major-version upgrades (`mongoose@9`, `node-cron@4`, `zod@4`).
