# Research sessions API

Use the same-origin authenticated Next.js session cookie. All endpoint responses are JSON and private. Send `Content-Type: application/json` for writes. IDs are UUIDs. The browser creates one request ID per submission and reuses it when retrying a save whose outcome is uncertain.

| Method | URL | Response |
| --- | --- | --- |
| GET | `/api/sessions?page=1` | `{ items, next_page }` · 25 sessions per page, newest first |
| POST | `/api/sessions` | `{ item }` · accepts `id` and `research_code` |
| GET | `/api/sessions/[id]` | `{ item }` · UUID, research code and creation timestamp |
| GET | `/api/sessions/[id]/readings?page=1` | `{ items, next_page }` · 100 readings per page, newest observation first, UUID descending for ties |
| POST | `/api/sessions/[id]/readings` | `{ item }` · accepts `id`, `volume_ml` and optional `observed_at` |
| GET | `/api/preferences` | `{ preferences }` · value or `null` for a new account |
| PUT | `/api/preferences` | `{ preferences }` · accepts `threshold`, `units`, `themePreference` and `notifications` |

`next_page` is a number or `null`. Writes return **201** on creation or **200** when the same saved submission is retried. Reusing an ID with conflicting data returns **409**. **400** means invalid input, **401** means sign-in is required, **404** covers a missing or inaccessible session, and **503** means setup or the database/auth service needs attention. Error bodies contain `{ "error": "…" }`. The server derives ownership from the authenticated user.

The preferences payload is a full replacement. Threshold is a whole number of mL from 100 to 1000, units are `mL` or `L`, theme is `light`, `dark`, or `system`, and notifications are a boolean preference.

PostgreSQL limits successful writes per account per UTC minute to 15 new sessions, 120 new readings, and 30 preference changes. When a limit is reached, the API returns **429** with `Retry-After: 60` seconds. The counter uses an atomic write and is also applied to direct Data API mutations.

## Simulated reading example

```http
POST /api/sessions/32f1bf77-4ca1-4945-97f6-a0712b6a40ff/readings
Content-Type: application/json

{"id":"a2cd6494-15ab-46d7-8f21-4abf22c750e0","volume_ml":125}
```

```json
{
  "item": {
    "id": "a2cd6494-15ab-46d7-8f21-4abf22c750e0",
    "session_id": "32f1bf77-4ca1-4945-97f6-a0712b6a40ff",
    "observed_at": "2026-12-08T09:00:00+00:00",
    "recorded_at": "2026-12-08T09:00:00+00:00",
    "volume_ml": 125,
    "source": "simulated"
  }
}
```

## Teammate handoff

- `volume_ml` is a whole-number volume observation from 0 to 10,000 mL. Zero is a recorded volume. With no measurement, leave the observation absent. The UI converts mL to L for display and stores mL.
- `observed_at` accepts ISO 8601 with a timezone, from 2000 onward and up to five minutes ahead. The database fills it with server time when omitted. `recorded_at` is set by the database. The table and print view show UTC.
- `source` is set to `simulated` by the database. The saved chart, report and printable view use the same reading page. The public demo uses its own fixtures.
- Add future device ingestion through a separate server-side integration with per-device authentication and an explicit link to an authorized research session. Define hardware measurements, their units and provenance through a new migration. Keep all device credentials server-side. Give model inference its own server-side path with its version, input observation IDs and result timestamp. Display device connection or model output only when that integration supplies the state.
