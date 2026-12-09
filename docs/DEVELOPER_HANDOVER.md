# Developer handover

## Running the project

Use Node.js 24 and pnpm 12.3.4. Install from the lockfile with `pnpm install --frozen-lockfile` and run `pnpm dev`. The standard preview is `http://localhost:3000`. Keep `.env.local` on the workstation and start from `.env.example` on a new checkout. Use the Supabase URL and publishable key for the intended test project. The demo also runs with the template values.

| Area | Where to start |
| --- | --- |
| Pages, authentication and private workspace | `app/`, including `app/auth` and `app/workspace` |
| Feature UI and shared navigation | `components/` |
| Settings, research data access and validation | `lib/preferences.ts`, `lib/research/`, `lib/supabase/` |
| Synthetic fixtures | `data/demo.ts` |
| Database schema and acceptance checks | `supabase/migrations/`, `supabase/tests/` |
| System status | `app/api/system-status/route.ts`, `lib/integration-status.ts` |

## Storage and authentication

Authenticated requests carry the user's Supabase session through the Next.js server client. PostgreSQL policies limit settings, sessions and readings to their owner. The database also limits write frequency. Reports derive their content from the same authorized session and readings shown in the workspace. A report does not require a separate database table.

The Mumbai test project was provisioned with a quoted monthly project cost of $0. Its two existing migrations were applied with Supabase MCP. MCP recorded versions `20261207233651` and `20261207233652` for the local `research_sessions` and `research_preferences_and_write_limits` migrations. To switch that same database to CLI migration management, reconcile these versions in its migration history before pushing. Do not replay the create-table statements against an existing schema.

The auth callback is `/auth/confirm`. See [README](../README.md) for the allowed localhost callback URL and email templates. Verify signup confirmation and password reset with a controlled test mailbox before deployment. Review SMTP and Auth settings for the actual deployment origin separately.

## Integration contract

The UI renders per-record provenance. The existing research write API records simulated observations. Keep that API separate from any future verified device ingestion. See [research API contract](RESEARCH_API.md) for the current payloads and units.

For integration metadata, set server-side `MOMENT_INTEGRATION_STATUS_URL` to a trusted HTTPS endpoint. Return an ISO timestamp in `observedAt`, a verified boolean `hardwareConnected`, and a model object with `ready` and, only when known, `version`. The app refreshes every 30 seconds and discards data older than 90 seconds. Connection status describes the current integration. Existing fixture records remain labelled as simulations regardless of that status.

Future device ingestion should authenticate devices server-side and resolve each device to an authorized research session before accepting measurements. Future inference should persist its actual model version, input observation IDs, and generation timestamp. Preserve source provenance for both pathways and apply ownership policies before displaying real records. This handover covers interfaces and boundaries. Any clinical use would require separate validation and approval.
