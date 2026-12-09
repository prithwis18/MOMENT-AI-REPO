# Security and verification

MOMENT AI is a synthetic research prototype. Account settings, sessions and readings use PostgreSQL. A printable report is rendered from the authorized session and its readings.

## Security review

| Area | Implementation |
| --- | --- |
| Authentication | Supabase Auth handles signup, email confirmation, sign-in, local sign-out and password recovery. Server-side claims verification gates private pages and API routes. Recovery is bound to the Auth session ID. |
| Sessions and redirects | Auth cookies use HTTP-only and SameSite=Lax attributes, with Secure set in production. Private responses use no-store. Redirect destinations are restricted to recognized internal paths. |
| Authorization | RLS scopes session data and account settings to the authenticated owner. Restricted column grants prevent changing ownership. The reading foreign key requires the same owner and session. Restrictive policies exclude Supabase anonymous accounts. |
| CSRF and validation | Mutation routes require bounded JSON bodies and reject conflicting origins. Next.js verifies Server Action origins. Server validators and database checks constrain the accepted data. |
| SQL and error handling | The application uses the Supabase client with structured operations. API errors return generic messages and expected status codes. |
| Abuse controls | Supabase Auth applies its service-side limits. A private PostgreSQL trigger applies per-account write budgets across app instances and direct Data API writes. The API reports a rate limit with HTTP 429 and Retry-After. |
| Browser protections | An enforced CSP limits resource origins and disables eval in production. Frame ancestors are denied. Additional headers cover MIME sniffing, permission policy, referrers and HSTS. |
| Credentials | The server uses a publishable key and the signed-in user's session. Local configuration, package caches, build output and the internal test fixture are outside the source ZIP. |

The CSP allows inline scripts and styles for Next.js hydration and the existing visual components. It constrains origins but does not provide nonce-based inline script protection. Write budgets control successful database changes. A previously issued access token can remain valid until expiry after a session is revoked, so review the Auth token lifetime before deployment. Configure ingress limits and monitoring for expected traffic. Review Supabase project access, Auth quotas, SMTP, redirect allowlists and production data policies in the real target project.

## Verification scope

- The frozen lockfile installed in an empty Windows test directory. TypeScript and the Next.js production build succeeded. The production dependency audit reported zero known vulnerabilities at the time it ran.
- Five Node validation tests passed. Both transactional SQL test files passed on an isolated PostgreSQL engine using PGlite with minimal Auth role and claim fixtures. That run tested ownership, settings upsert, anonymous-account denial, and atomic rejection of a write beyond the database budget.
- Chrome exercised signup, confirmation callbacks, password reset, sign-in/out, settings reload and re-login, session and reading creation, private report PDF generation, and cross-account denial against a disposable local Auth/Data API fixture backed by PostgreSQL. It also checked rejected cross-origin writes, auth cookie flags, and HTTP 429 with Retry-After.
- Chrome loaded ten public routes at 320, 768 and 1280 pixels. The production browser run checked reduced-motion hydration, keyboard skip navigation, the mobile menu, and the enforced CSP.
- The development preview passed interaction checks for timeline replay, keyboard sensor selection, the calibration walkthrough, browser-only preferences, and printable report selection.
- These local fixture results predate the final hosted pass below.

## Final verification · 8 December 2026

| Check | Result and evidence |
| --- | --- |
| Project and configuration | Supabase confirmed the organization was on Free and quoted $0 monthly. The private test project `MOMENT-AI` was created in Mumbai. Its URL and publishable key are configured in the ignored local environment file. |
| Hosted migrations | Both migrations succeeded and appear in project history. Hosted SQL confirmed RLS was active on all three public research tables, with 4 policies on preferences and 3 each on readings and sessions. |
| Hosted policy tests | Both rollback-based SQL suites ran without error against the hosted database, covering owner isolation, restricted ownership updates, anonymous access and the write budget. |
| Hosted request flow | The real Supabase SDK authenticated two synthetic accounts. Next.js API checks covered signed-out denial, preferences, session and reading creation, safe retries, cross-origin rejection, cross-account read/write rejection, authorized server-rendered reports, sign-out and persistence after a fresh sign-in. |
| Hosted browser flow | Chrome passed sign-in, sign-out and re-login, settings save, session and reading creation, report viewing, PDF generation, and cross-account denial against hosted Supabase. Both task-created fixtures were removed after testing. |
| Public browser coverage | Chrome passed the 12-page matrix at 320, 768 and 1440 pixels. Interactive checks covered chart history and projection tooltips, replay controls, keyboard sensor selection, the calibration walkthrough, preferences save/reset, report selection and print launch, the system status link, skip navigation and the mobile menu. These were scenario checks, not an exhaustive click test of every control. |
| Build and dependencies | TypeScript and the production build passed with hosted configuration. Seven Node tests passed. The production dependency audit reported no known vulnerabilities. |
| Remaining Auth and operations checks | Hosted signup confirmation email and password-reset email delivery were not exercised. The test accounts were preconfirmed synthetic fixtures. The connection did not expose the Supabase Advisors tool. |

The development server on port 3000 serves the web preview. In the restricted shell its outbound connection returned `EACCES`. The network-authorized local production build on port 3001 was used for hosted checks. The application was not publicly deployed.

The overview chart now calculates pointer positions using the SVG screen transform and selects a plotted point for the displayed value. Pointer positions outside the plotting area clear the tooltip.

See [developer handover](DEVELOPER_HANDOVER.md) for migration history, runtime setup and the future integration contract.

## Development changes

- Preserved routes and demo features while archiving stale files and removing an unused analytics dependency and browser database client.
- Added account preferences and write limits in a second migration, keeping the original migration version intact. Account preference writes use the established authenticated API pattern.
- Added keyboard skip navigation and a workspace loading skeleton. Separated simulation clock updates from display preference state, and run that clock on the overview and predictions pages where it is used.
- Added a 77,310-byte WebP variant of the original 1,276,591-byte logo. The original format and asset URL remain available.
- Retained synthetic data provenance and documented the future integration boundaries in [the research API contract](RESEARCH_API.md).
