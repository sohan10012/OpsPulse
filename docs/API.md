# OpsPulse REST API Reference

Base URL: `/api/v1`

Interactive Swagger UI is available at `/api-docs` in non-production environments.

## Response Envelope

Success:
```json
{
  "success": true,
  "data": {}
}
```

Error:
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human-readable message",
    "details": {}
  }
}
```

## Authentication Endpoints

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| POST | `/auth/register` | Public | Register user & set HTTP-only JWT cookie |
| POST | `/auth/login` | Public | Authenticate & set HTTP-only JWT cookie |
| POST | `/auth/logout` | Public | Clear session cookie |
| GET | `/auth/me` | Cookie | Get current authenticated user |

## Services Endpoints

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/services` | Cookie | List services (supports `search`, `health`, `category`, `sortBy`, `sortOrder`, `page`, `limit`) |
| POST | `/services` | Cookie | Create a new monitored service |
| GET | `/services/:id` | Cookie | Get service details |
| PATCH | `/services/:id` | Cookie | Update service configuration |
| DELETE | `/services/:id` | Cookie | Delete service and cascade-delete checks & incidents |
| POST | `/services/:id/check` | Cookie | Trigger immediate manual health check (rate-limited) |
| PATCH | `/services/:id/monitoring` | Cookie | Enable or pause monitoring (`{ monitoringEnabled: boolean }`) |
| GET | `/services/:id/checks` | Cookie | Paginated historical health checks |
| GET | `/services/:id/analytics` | Cookie | Latency & observed uptime analytics (`range=24h\|7d\|30d`) |

## Incidents Endpoints

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/incidents` | Cookie | List incidents (supports `serviceId`, `severity`, `status`, `source`, `from`, `to`, `page`, `limit`) |
| POST | `/incidents` | Cookie | Create a manual incident |
| GET | `/incidents/:id` | Cookie | Get incident details and timeline |
| PATCH | `/incidents/:id` | Cookie | Update severity, status, title, or description |
| POST | `/incidents/:id/acknowledge` | Cookie | Acknowledge incident (moves `open` → `investigating`) |
| POST | `/incidents/:id/notes` | Cookie | Add investigation note to timeline |
| POST | `/incidents/:id/resolve` | Cookie | Resolve incident with optional `resolutionNotes` |

## Dashboard, Activity, Account & System

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/dashboard/summary` | Cookie | KPI summary (`range=24h\|7d\|30d`) |
| GET | `/dashboard/analytics` | Cookie | Chart time series & distributions (`range=24h\|7d\|30d`) |
| GET | `/activity` | Cookie | Reverse-chronological activity logs (`eventType`, `entityType`, `page`, `limit`) |
| PATCH | `/account/profile` | Cookie | Update user name |
| PATCH | `/account/password` | Cookie | Update password (verifies `currentPassword`) |
| GET | `/health` | Public | Liveness probe |
| GET | `/ready` | Public | Readiness probe (verifies MongoDB connection) |
