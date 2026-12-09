# MOMENT AI

MOMENT AI is a maternal blood-loss monitoring research prototype. The public demo includes replay, sample forecasts, sensor and calibration simulations, sessions and printable reports. **Workspace** opens your private research sessions. Use made-up research codes and synthetic volumes. The prototype has no physical sensor, model inference or clinical use.

## Run on Windows

Open PowerShell. Install Node.js 24 LTS and use the project's pinned pnpm version. If you already have pnpm 12.3.4, skip the npm command.

```powershell
git clone https://github.com/prithwis18/MOMENT-AI-REPO.git
Set-Location MOMENT-AI-REPO
npm.cmd install --global pnpm@12.3.4
pnpm.cmd install --frozen-lockfile
pnpm.cmd dev
```

Open http://localhost:3000. The demo works before setting up Supabase. In a browser, select **Workspace** → create an account or sign in → create a session such as `SIM-001` → add a simulated reading → open the report → print. Select **Settings → Save preferences** to save display choices to your account when signed in, or to the current browser in demo mode.

## Set up accounts and saved records

1. Create a new Supabase project for synthetic research. In the dashboard's **Connect** dialog copy the Project URL and its **Publishable key**. Store them locally with these commands. Keep database passwords and privileged keys out of the app.

   ```powershell
   if (-not (Test-Path -LiteralPath '.env.local')) {
     [System.IO.File]::Copy((Join-Path $PWD '.env.example'), (Join-Path $PWD '.env.local'), $false)
   }
   notepad.exe .env.local
   ```

   Fill in the two values in Notepad and save. The exact variables are `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. The setup above preserves an existing local configuration. Keep `.env.local` out of Git and source archives. Restart Next.js after changing it.

2. For a new project, apply all six SQL files in [supabase/migrations](supabase/migrations/) in filename order. The CLI commands below track migration history. You can instead apply the same files in that order in the SQL Editor of a new project. Use one migration path per project.

   ```powershell
   if (-not (Test-Path 'supabase/config.toml') -and -not (Test-Path 'supabase/config.jsonc')) {
     pnpm.cmd dlx supabase init
   }
   pnpm.cmd dlx supabase login
   pnpm.cmd dlx supabase link --project-ref YOUR_PROJECT_REF
   pnpm.cmd dlx supabase db push --dry-run
   pnpm.cmd dlx supabase db push
   ```

   The CLI asks for credentials when needed. Keep them in that prompt. The migrations create the research tables, indexes, access policies and database write budgets. [Supabase migration guide](https://supabase.com/docs/guides/local-development/database-migrations)

3. In **Authentication → URL Configuration**, set **Site URL** to `http://localhost:3000` for local testing. Add `http://localhost:3000/auth/confirm**` under **Redirect URLs**. Add the same callback pattern for each trusted deployment origin. The suffix accounts for the query string. Use the same localhost spelling and port when opening the app.

4. For immediate password signup, leave Email enabled and switch **Confirm email** off under **Authentication > Sign In / Providers > Email**. Keep the **Reset password** email template configured for password recovery. If you intentionally keep email confirmation enabled, use a confirmation link template; the app will show a message until Supabase issues a session. The app supplies a callback URL that already includes a query string.

   ```html
   <a href="{{ .RedirectTo }}&amp;token_hash={{ .TokenHash }}&amp;type=email">Confirm email address</a>
   <a href="{{ .RedirectTo }}&amp;token_hash={{ .TokenHash }}&amp;type=recovery">Reset password</a>
   ```

   Hosted test email delivery can require custom SMTP. Supabase CLI with Docker and Mailpit can also test email locally. [Auth redirects](https://supabase.com/docs/guides/auth/redirect-urls) · [Local Auth email testing](https://supabase.com/docs/guides/auth/testing-auth-flows)

## Verify

```powershell
node --test tests/*.test.mjs
pnpm.cmd exec tsc --noEmit
pnpm.cmd build
pnpm.cmd audit --prod
```

Use two distinct test accounts. Check that the first account sees its session, readings and saved preferences after refresh and a fresh sign-in. Copy the detail, report and printable URLs into a second browser profile signed in as the second account. Sign out in the first browser and confirm that private URLs lead to sign-in. Run [account_isolation.sql](supabase/tests/account_isolation.sql) and [preferences_and_limits.sql](supabase/tests/preferences_and_limits.sql) in a disposable project after applying both migrations. Each SQL test rolls back its fixtures.

## Deploy with Vercel

After verifying the local account journey, import this repository into Vercel and select the Next.js preset with the repository root as the project root. Use Node.js 24, keep the lockfile, and set the two Supabase environment variables for the intended environments. To use the pinned package manager, set `ENABLE_EXPERIMENTAL_COREPACK=1` in Vercel. Add the preview's callback to Supabase before testing signup or recovery there. For an approved release, set the Supabase Site URL to the final HTTPS URL and add its callback to Redirect URLs. [Vercel build settings](https://vercel.com/docs/builds/configure-a-build)

## Where to edit things

The optional server-only `MOMENT_INTEGRATION_STATUS_URL` can point to a trusted HTTPS status service. It may return `{"observedAt":"<current ISO timestamp>","hardwareConnected":false,"model":{"ready":false,"version":null}}`. The site polls every 30 seconds and treats reports older than 90 seconds as unavailable. Report a model version only when ready and hardware connectivity only after a verified connection. This service updates integration metadata. Existing fixture readings, predictions and reports retain their simulation labels.

| Work | Folder or file |
| --- | --- |
| Edit the public dashboard | `components/overview/overview.tsx` |
| Edit the public demonstration fixtures | `data/demo.ts` |
| Change the saved session form or chart | `components/sessions/research-forms.tsx`, `components/sessions/session-chart.tsx` |
| Change the saved report or its print layout | `app/workspace/[id]/report/`, `components/reports/research-observations.tsx`, `app/print/[session]/`, `app/pages.css` |
| Edit routes, account pages and API handlers | `app/` |
| Edit auth clients or data operations | `lib/supabase/`, `lib/research/` |
| Change database rules | Add a new SQL file under `supabase/migrations/` |
| Edit shared controls or motion | `components/ui/`, `lib/motion.ts` |

See [developer handover](docs/DEVELOPER_HANDOVER.md), [API contract](docs/RESEARCH_API.md), [project structure](docs/PROJECT_STRUCTURE.md), [security and verification](docs/SECURITY_AND_TESTING.md), and [run progress](docs/PROGRESS.md).

## Machine workspace

Apply the machine, account deletion, demo protection and device reading migrations after the two research migrations. The dashboard and machine routes use Supabase SSR auth and user-scoped RLS. The account is the machine owner. A QR contains only the scan URL and never grants access. Set server-only APP_BASE_URL to the browser-reachable origin. A localhost URL can be opened only on the development machine.

In Supabase Auth URL Configuration, use the local Site URL when developing at http://localhost:3000. Add the exact app callback origin and /auth/confirm path to the redirect allowlist. Use the actual origin of alternate previews when testing email links. Use synthetic accounts and keep test Auth settings separate from production settings.

To enable the shared read-only demo, follow the provisioning steps below.

For future hardware writers, record source=device only through a trusted ingestion boundary. Authenticate the machine, validate timestamp and volume, and maintain machines.connection_verified_at using that trusted path. Owner UI writes can only create simulated readings. A verified connection plus a device reading no older than 60 seconds produces the verified status. Until a trusted integration exists, status stays offline or simulated. Model metadata still uses the existing system status interface.

Account self-deletion requires a current-password reauthentication. A self-only database function checks the fresh password AMR claim and rejects demo/anonymous callers. The guard applies to demo Auth password or email changes even outside the application. Audit Auth and backing storage conventions before expanding account deletion to other product data.

### Provision the local shared demo

Use a dedicated synthetic email, a random password (16?72 bytes), and the same project?s server-side service-role key. Store them in .env.local as DEMO_EMAIL, DEMO_PASSWORD and SUPABASE_SERVICE_ROLE_KEY. The project URL and publishable key must also be set. From the workspace root run `pnpm seed:demo`. Re-running uses the same fixture IDs and preserves the machine QR code. The provisioner refuses to convert an existing ordinary account. Restart Next.js after setting credentials. The demo can sign in with its email and password after seeding. Missing-account repair and device ingestion require the server-only service-role key.

See [Supabase email setup](docs/SUPABASE_EMAIL_SETUP.md) for password signup and recovery SMTP.

## Release and integrations

Copy .env.example to .env.local and fill the required values using Deployment and Supabase email setup. Run the migrations in order, then pnpm install --frozen-lockfile and pnpm build. Device ingestion needs a server-only service role key. Normal app sign-in continues using the publishable key. See [deployment](docs/DEPLOYMENT.md), [hardware](docs/HARDWARE_INTEGRATION.md), [ML](docs/AI_ML_INTEGRATION.md), [security](docs/SECURITY_AUDIT.md) and [tests](docs/TEST_REPORT.md).
