# Known Limitations & Architectural Trade-offs

1. **Single-Instance Monitoring Scheduler**:
   - The `node-cron` scheduler and `activeServiceChecks` in-memory lock are designed for a single backend instance.
   - Running multiple horizontal replicas of `server` without a distributed lock (e.g., Redis Redlock or MongoDB lease-based `findOneAndUpdate` locking) would cause duplicate scheduled checks across instances.
   - In-memory locks are cleared on process restart, which allows safe single-instance recovery of due checks (`nextCheckAt <= now`).

2. **Cascade Deletion Without Replica-Set Transactions**:
   - To remain compatible with standalone MongoDB, MongoDB Memory Server, and single-node Docker setups, `deleteService` deletes child `HealthCheck` and `Incident` documents before removing the parent `Service` document (rather than requiring a multi-document replica-set transaction). If a child deletion fails, the parent `Service` remains intact so the operation can be retried.

3. **Substring Regex Search & Offset Pagination**:
   - `listServices` uses escaped, length-bounded, owner-scoped case-insensitive regex queries to preserve substring matching semantics (e.g., partial URL or hostname matches). At large per-user service counts, this performs an `O(N)` per-owner scan.
   - Collection endpoints use validated offset pagination (`page`, `limit <= 100`) with deterministic sorting; cursor-based pagination is a natural future optimization for very deep pages.

4. **Observed Check-Based Uptime vs. Continuous Availability**:
   - Observed uptime is calculated strictly as `(successful completed checks / total completed checks) * 100` within the selected time window (`24h`, `7d`, `30d`).
   - Missing check intervals (e.g., while a service is paused or before registration) are never counted as successful checks. When zero checks exist, the API returns `null` and the UI displays `N/A`.

5. **Monitoring & Activity Log Retention**:
   - `HealthCheck` documents are automatically expired by a MongoDB TTL index after `HEALTHCHECK_RETENTION_DAYS` (default: 30 days).
   - `ActivityLog` documents are automatically expired by a MongoDB TTL index after `ACTIVITY_LOG_RETENTION_DAYS` (default: 90 days).

6. **CSRF Defense**:
   - Authentication uses `httpOnly`, `sameSite: 'lax'` cookies combined with strict CORS origin enforcement (`CLIENT_URL`) and JSON `Content-Type` requirements on state-changing endpoints. If deploying across different top-level domains, explicit CSRF tokens or `sameSite: 'strict'` should be added.

7. **Simulated Demo Transport & External Endpoints**:
   - Demo services seeded by `server/scripts/seed.js` use `isSimulated: true` and `source: 'simulated'` so demonstrations do not depend on external internet endpoints or generate false production telemetry.
   - Genuine HTTP/HTTPS monitoring depends on outbound network reachability from the backend host and blocks private/loopback/link-local addresses via SSRF validation.

8. **Dependency Advisories**:
   - `npm audit --omit=dev --json` reports 5 advisories tied to `mongoose@8` (`mongodb` driver SRV/timeout/OIDC), `node-cron@3` (`uuid` buffer bounds), and `zod@3` (oversized constrained collections). All upstream fixes require major-version breaking upgrades (`mongoose@9`, `node-cron@4`, `zod@4`). OpsPulse does not use MongoDB OIDC auth, caps JSON bodies at `100kb`, and does not pass user buffers to `uuid`.
