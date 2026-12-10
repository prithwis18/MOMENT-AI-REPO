# Performance report

The last controlled comparison used the Run 4 local production build and Chrome. See the per-route table and method in [PROGRESS.md](PROGRESS.md). Login JS transfer reduced from 200.0 to 149.6 KiB; Dashboard and Machine each transferred about 10 KiB more. Local LCP for Dashboard changed from 156 to 96 ms and Machine from 496 to 364 ms. CLS stayed at zero for both and Login.

Run 5 adds request-specific nonces, so app pages render dynamically. Hosted machine history uses indexed owner, machine and timestamp queries. The device-key table has a primary key on machine_id and serializes changes per enrolled machine.

## Live telemetry and navigation · 10 December 2026

The four-second refresh previously re-rendered the route and repeated session verification, machine lookup and historical queries. Navigation also verified fresh sessions in both the proxy and the protected page. The new feed requests only recent telemetry, merges overlapping responses by reading ID and stops stale requests on navigation. The protected server still verifies authentication and applies RLS. The dashboard renders recent readings while the historical warning query is pending.

Median production time to first byte from the same Windows PC, five signed-out HTTP requests per route. Protected routes in this table measure their signed-out response.

| Route | Before | After |
| --- | ---: | ---: |
| About | 519 ms | 499 ms |
| Overview | 509 ms | 488 ms |
| Machine | 512 ms | 491 ms |
| Reports | 494 ms | 483 ms |
| System status | 505 ms | 471 ms |

Headless Edge rendered the production sign-in heading after a Dashboard click in a median 810 ms at 1366 px and 686 ms at 390 px. A separate authenticated test using the local production build and isolated Supabase responses rendered Reports in a median 340 ms at 1366 px and 339 ms at 390 px. Neither test measures production authenticated navigation or interaction-to-next-paint.

The ESP32 returned to Wi-Fi and submitted new records after firmware upload. Six consecutive production receipt intervals ranged from 2.927 to 3.198 seconds. In a browser fixture, a new sample appeared in 5.076 seconds. The fixture also passed in-place rendering, reconnecting and offline transitions, automatic recovery, retained stale readings, patient-window isolation and a maximum of one in-flight feed request. The feed uses a five-second same-origin poll. Direct Supabase Realtime was left disabled because the existing session token is HTTP-only and the application has no browser-safe Realtime credential.

The telemetry query uses the existing `readings_machine_time` index. A disposable PostgreSQL fixture with 100,000 rows selected that index and executed the latest-reading query in 3.139 ms. This was a fixture query plan, with production database timings unmeasured.

### Modified files

[The application commit](https://github.com/prithwis18/MOMENT-AI-REPO/commit/650aad988c69fcdd2ca247b1532f7f8f916dfa1d) lists the changes to routes, telemetry components, navigation, styles, authentication scheduling and tests. The follow-up changes `components/overview/live-overview.tsx` and `components/overview/device-dashboard.tsx` to stream warning history, and updates this report. The board workspace changed `src/BenchWifi.cpp` to discard queued samples older than 12 seconds while preserving retries with the same reading ID.
