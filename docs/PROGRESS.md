# Phase 1 and Phase 2 progress

## Completed

- Created this progress log. No phase work was started.

## Tests run in this session

- Local: Checked the expected master prompt path and searched the workspace and source ZIP for it.
- Hosted: No hosted tests were run.

## Blocked

- `docs/CODEX_MASTER_PROMPT.md` was absent from the workspace and source ZIP. The Phase 1 and Phase 2 requirements could not be read.

## Next run

- Obtain the master prompt, read it in full, and execute only Phase 1 and Phase 2. Record the checks actually run and their results here.

## Latest run · Phase 3, Phase 6 and Phase 9

### Completed

- Read this progress log and checked the requested master prompt path again.
- Completed the independently requested isolation tests against the hosted MOMENT-AI test project using synthetic data. No application code, migrations, or phase deliverables were changed.

### Tests run

- Local: Checked the expected path and searched the workspace for the master prompt. No local application tests were run.
- Hosted SQL: Both rollback-based isolation suites passed. They covered session and reading ownership, preference ownership, anonymous denial, and the existing write limit.
- Hosted Auth and Data API: Two temporary accounts signed in independently. Account A could create and read its own synthetic session, reading, and preferences. Account B could read none of those records, could not insert a reading into A's session, and could not update A's preferences. The test accounts and local fixture files were removed after the run.
- Browser UI and email confirmation were outside this isolation run and were not tested.

### Blocked

- `docs/CODEX_MASTER_PROMPT.md` is still missing, so the exact requirements for Phase 3, Phase 6 and Phase 9 could not be read or implemented.

### Next run

- Add or attach the master prompt. Read it in full and continue only with the phases authorized for that run.

## Latest run · Phase 4, Phase 5 and Phase 8

### Completed

- Read the previous progress notes. Searched for the requested master prompt again.
- Ran the independently requested responsive and performance baseline checks. No application code, brand assets, logo, or palette settings were changed.

### Tests run

- Local responsive check: Headless Chrome against the local production build on port 3001. Twelve signed-out routes loaded successfully with a visible page heading and no page-level horizontal overflow at each of 320, 390, 768, 1024, 1280, 1440 and 1920 px. All 84 page/viewport checks passed. This covers the signed-out screens, including the workspace redirect and demo print view.
- Local performance baseline: Dashboard navigation in five fresh browser contexts per width, using headless Chrome, localhost, and no simulated throttling. Medians are measured from navigation start.

| Width | TTFB | DOMContentLoaded | Page load | Post-change comparison |
| --- | ---: | ---: | ---: | --- |
| 390 px | 3 ms | 34 ms | 106 ms | Pending implementation |
| 1440 px | 4 ms | 39 ms | 106 ms | Pending implementation |

First Contentful Paint was only captured in one run per width and was omitted from the baseline comparison.

- Hosted: No hosted tests or database changes in this run.

### Blocked

- `docs/CODEX_MASTER_PROMPT.md` is still missing. The exact Phase 4, Phase 5 and Phase 8 scope remains unknown, so implementation and an after measurement are pending.

### Next run

- Read the supplied master prompt in full and carry out only the phases authorized for that run.
- Repeat the same viewport and dashboard measurements after authorized UI changes. Compare the before and after medians under the same conditions.

## 2026-12-08 ? Account and machine workspace

- Implemented in the writable staging copy: default signup, in-place sign-in toggle, recovery and reset pages, safe QR returns, read-only demo action, profile, My Machines, owner-only machine management, reports and printing, calibration history and due indicators, QR preview/PNG/label and rotation, and explicit simulated/device status.
- The clean source archive contains this checkpoint. The managed workspace helper failed to initialize and the effective Windows account could not write E:/moment. The existing development server on port 3000 still responds with HTTP 200. The updated staging preview runs on port 3002.
- Local verification: Chrome tested signed-out dashboard/reports/settings/machine/QR redirects with the expected return destinations, signup/sign-in toggle without navigation, forgot/reset routes, rejection of an external return URL, and no hydration or runtime exceptions on those flows. Seven existing Node tests passed. The isolated PostgreSQL test applied all migrations and checked two synthetic identities, cross-owner read/update/delete rejection, QR rotation, simulated origin protection, demo read-only rules, the demo Auth guard, and freshness-gated self-deletion.
- Hosted verification: the free Mumbai test project accepted the machine workspace, self-delete and demo Auth guard migrations. A rolled-back transaction with two synthetic Auth user rows verified hosted RLS for machine, report, calibration and reading reads/updates/deletes, denied a cross-owner report insert, denied QR lookup from the other identity, rotated the QR for the owner and verified demo read access, blocked writes and account deletion. A second rolled-back test verified that changing or deleting the demo Auth row is denied while sign-in timestamp updates are allowed. These tests emulate authenticated JWT identity in PostgreSQL and leave no test accounts or rows behind.
- Pending: browser sign-in with two actual Supabase test accounts and authenticated UI end-to-end, signup confirmation and recovery email delivery, production Auth Site URL and redirect allowlist verification, persistent demo account/secret provisioning and fixture seeding, QR camera and physical print testing. The available Supabase connector exposes database operations but no Auth user administration or URL configuration tool. The master prompt file was absent at the requested path, so the attachment was used as the source of requirements.
- Demo policy is shared read-only, enforced by RLS and the Auth guard. Demo and QR request limits are bounded in memory per server process. Multi-user machine access is deferred because owner-only isolation is the current contract. No live hardware or ML is implemented. Machine and history lists fetch the first 100 records (20 latest readings); pagination remains open.
- No credentials were included in the archive. No public deployment, GitHub push, or remote addition was performed.
- The final production build completed successfully and TypeScript passed during the build.

### Single-machine dashboard

- Removed the My Machines list, Add Machine form and Delete Machine control from the UI. The dashboard entry opens the earliest registered machine visible to the account, using the machine ID to break timestamp ties. An account without a machine sees a short empty state. Machine editing and QR rotation remain available.
- No changes to machine IDs, database schema, RLS, public codes or machine mutation actions.
- Local staging verification: TypeScript, source assertions for removed and retained controls, signed-out HTTP redirect on port 3002, and original port 3000 availability passed. Signed-in dashboard routing was not exercised with a live account. No hosted changes or tests for this update.
- The managed runner could not initialize for E:/moment, and the original checkout does not contain the machine feature. Updated the same writable staging copy and preview as the prior checkpoint.

### Demo account sign-in diagnostics and provisioning

- Root cause: DEMO_EMAIL and DEMO_PASSWORD were unset in both .env.local files, so the demo action exited before contacting Auth. SUPABASE_SERVICE_ROLE_KEY was also unset. The hosted test database contained zero profiles marked as demo. No credentials were printed.
- The action now logs fixed reasons server-side for missing configuration, rate limits, Auth failures and profile checks. The browser receives one generic error. Invalid credentials from Auth are reported as ambiguous because the provider can use the same code for unknown accounts and incorrect passwords.
- Added scripts/provision-demo.mjs, a Node CLI that uses the server key to create or reuse a confirmed dedicated demo user, verifies its password, marks it read-only, and inserts deterministic synthetic machine, report, calibration and reading fixtures. An existing ordinary account with the configured email is rejected. Fixture inserts preserve existing data and QR codes.
- Local verification: TypeScript and script syntax passed. The script failed safely with missing configuration before issuing requests. Chrome confirmed the generic message, no credential fields or direct Supabase request in browser network traffic, and the server printed only the missing variable names. Hosted read-only inspection confirmed demo count and service-role grants.
- Pending: positive demo login and dashboard, successful provisioning and second-run checks, and credential inspection on the successful browser flow require the three dedicated server-side values. No Auth user or fixture was created and no hosted changes were made. Source and docs were updated in the staging copy used by localhost:3002. No GitHub push.

### Signup OTP and demo self-repair

- Added signup verification with a six-digit OTP, a server-only pending signup cookie, five attempts per email per minute, and a server-enforced 60-second resend cooldown. Signup checks that hosted email confirmation is enabled before creating the account. Existing password recovery continues using the emailed link and recovery-session binding.
- Added pnpm seed:demo and reused its provisioner for demo login self-repair. The service-role lookup only creates an account when the configured email is absent. Successful repair retries sign-in once. Demo login and configuration diagnostics emit fixed server messages, while the browser receives a generic error. Settings displays a Demo account badge. Rate limits and repair concurrency locks are per process.
- Local checks passed: production build and TypeScript; Chrome generic demo failure and request inspection; missing OTP context, OTP form, wrong code rejected by hosted Auth, and disabled resend during cooldown. Mocked Supabase testing confirmed one demo account and four unique synthetic fixture IDs across repair and reseed. No actual email was sent.
- Hosted checks passed: public Auth settings report the Email provider and Confirm email enabled. Two rolled-back synthetic Auth identities verified read/update/delete isolation for machines, reports, calibration and readings, plus QR lookup isolation. These were database-role tests, not two browser sessions.
- Blocked: the three demo variables are not set and the hosted project has no configured demo profile. Hosted seed/self-repair, successful demo dashboard, and browser network inspection on success remain unverified. Auth template and SMTP configuration are blocked through the available MCP tools. Follow SUPABASE_EMAIL_SETUP.md in the Dashboard. New signup with a delivered code, successful resend and password-recovery email delivery remain unverified.
- Changes and tests used the staging preview on localhost:3002. E:/moment is not writable in the current runner, and its requested master prompt is absent. No GitHub push.

### C:/moment-work demo browser verification

- Worked only in C:/moment-work. Write access passed for the source, environment and progress files. Synced the staged OTP and demo improvements without copying environment files, dependencies, build outputs or secrets. The frozen install and TypeScript/production build passed.
- The local publishable key was rejected by hosted Auth with HTTP 401. The connected project's replacement publishable key returned HTTP 200. Replaced the compromised demo password with a fresh random value, set the localhost application origin, and ran the repeatable demo provisioner. No credential values were displayed or documented.
- Hosted: pnpm seed:demo succeeded twice and pnpm check:demo confirmed password sign-in, confirmed email, the read-only profile and the synthetic machine, report, calibration and simulated reading.
- Local Chrome at localhost:3000: the Demo account button opened the synthetic machine dashboard. Two immediate clicks produced one POST. The inspected request, response and dashboard HTML contained no configured demo credentials. The demo badge and absence of password-change and delete controls were checked. The OTP page showed the resend cooldown and rejected a wrong OTP using synthetic verification context. No runtime exceptions or hydration errors were observed during these checks.
- UNVERIFIED: successful signup through a delivered inbox OTP, resend and password reset email delivery, and the missing-user self-repair branch against live Auth. The server remains running at localhost:3000. No GitHub push.

### Part A � Machine styling and header fix

- Restored the existing Overview stat cards, charts and replay on the dashboard. Styled the machine header, segmented keyboard tabs, status and reading card, report and calibration views, and QR links using existing components and colour tokens. Put avatar and theme controls in distinct flex items.
- Chrome on localhost:3000 passed 375, 768, 1280 and 1920 px in light and dark mode. No page overflow, header control overlap, console errors or hydration warnings during these checks. Verified keyboard activation, synthetic status, reports, calibration, and QR image. Screenshots saved under .moment-check/part-a.
- Typecheck and production build passed. UNVERIFIED for Part A: physical QR scanning, physical printing, and device-origin live/stale samples. No Auth or demo-login changes.

### Part B � Dedicated Machine page, QR quick access and Profile

- Added Machine between Calibration and Settings. Moved the machine section to /machine and kept the original Dashboard stats, charts and replay on /. Kept the legacy machine detail routes available. Styled calibration history, due indicators, editable machine details, QR download/print, quick-access and regeneration dialogs, and Account Profile with the existing design system.
- QR redirects authenticated owners to the selected /machine unit; logged-out scans use the existing same-site login return. Wrong, retired and unauthorized codes show the same message. Code lookups retain the existing per-account rate limit. Demo and Auth actions were preserved.
- Browser: two real temporary synthetic Supabase accounts passed logged-out scan and return, owner direct scan, second-account denial, invalid-code denial, confirmation and rotation, retired-code denial and new-code access. The downloaded PNG matched the configured scan URL exactly. Verified the modal, printable label, calibration record insertion and profile display-name edit. Temporary Auth accounts were removed after testing.
- Chrome responsive checks passed at 375, 768, 1280 and 1920 px in light and dark mode. No document overflow, avatar/theme overlap, console errors or hydration warnings in the final run. Screenshots under .moment-check/part-b. Also disabled the floating Next development badge after screenshot review found it covered the avatar, then rechecked the avatar hit target at all requested widths. Typecheck and production build passed.
- UNVERIFIED: physical camera scanning and printing, deliberate QR rate-limit saturation, device-origin readings, and normal-account password change or account deletion end to end. No GitHub push.

### Part 1 - Runtime QR origin

- QR URLs are generated from the existing code at request time, using APP_BASE_URL, Vercel production host, an explicitly trusted production proxy, or the development default. Downloads and label images are private/no-store. The Details tab shows the resolved origin and a local-network print warning.
- Auth email callbacks use the same resolved origin; post-login and callback redirects remain same-site relative paths. Supabase and application sign-in behavior were preserved.
- Six URL helper tests, typecheck and build passed. Chrome verified the same code generated matching QR PNGs on localhost and a simulated deployed origin, localhost-only warning, no-store download, printable label, and a relative redirect for an unsafe callback target.
- UNVERIFIED: deployment on a public host, phone scanning, and delivered email callbacks on a public origin. Existing printed/downloaded QR files retain their original encoded URL. See DEPLOYMENT.md.

### Part 2 - Functionality audit and reliability

- Phase instructions: docs/CODEX_MASTER_PROMPT.md was absent in C:/moment-work. Used the requested Phase 6 and 9 checklist as the working scope.
- Added global and protected-route error/loading boundaries, bounded Supabase network and session verification, and separated expired sessions from upstream outages. Expired sessions return to a same-site login path with an explanation. Fixed settings sync after leaving login and repeated settings clicks. Added pending protection to profile and workspace actions that lacked it. Demo credentials, sign-in action and provisioning were preserved.
- Print headers for research session reports now explicitly mark simulated data and research use; synthetic machine reports have the same visible provenance.
- Chrome: 12 routes at 375, 768, 1280 and 1920 px, no horizontal overflow or observed runtime/hydration errors. Exercised demo sign-in, dashboard chart and replay, sensor selection, calibration simulator, machine and research print PDFs, expired-session notice, malformed signup input, and the five JSON API routes. Tested invalid preferences, session and reading API inputs, hosted valid research writes, and slow/interrupted preferences save with successful retry.
- Hosted Chrome: two temporary synthetic accounts verified QR owner access, login return, second-account denial, old-code invalidation and exact runtime URL PNG, plus the QR modal, label, calibration add and profile name change. Test accounts were removed.
- Local fault injection: a separate production process returned HTTP 503 from simulated upstream Auth. The protected Machine page rendered the recovery boundary while the preferences API returned 503 instead of redirecting. The fault process was for local testing only.
- All 13 unit tests, TypeScript and production build passed.
- UNVERIFIED: exhaustive per-control and wrong-input matrices, actual OTP/resend/reset email delivery, password change and account deletion through the UI, real integration/device behavior, physical label printing and phone scanning, public-host deployment, global layout crash and every route loading fallback. No GitHub push or remote addition.

### Run 4 - UI, motion and performance (Phases 4, 5 and 8)

- docs/CODEX_MASTER_PROMPT.md was present but empty. Used the supplied phase scope without modifying the file.
- Used the established palette, typography, logo and controls. Tightened account form hierarchy, Machine tabs, Settings profile placement, focus/hover and loading feedback, modal overflow, and printed QR label/report spacing. Refreshed representative mobile screenshots. Existing simulation provenance and auth/demo behavior were preserved.
- Moved route entrance motion to CSS and kept the current Framer Motion primitives inside the application shell. New entrance, tab, press and skeleton motion honors reduced-motion. Deferred the command palette until opened.
- Split the shared section entry into route-specific components and disabled eager header navigation prefetch after measuring extra JavaScript downloads. Removed a duplicate protected machine query and ran the visible panel query in parallel with the profile lookup. Hosted index inspection confirmed owner history, QR uniqueness, machine readings by machine ID plus recorded time, report history and calibration history. No migration was needed.
- Chrome production passed 176 route/theme/width checks (22 views at 375, 768, 1280 and 1920 px in light/dark mode). No document overflow, console errors or hydration warnings. Reduced motion, keyboard tabs, mobile menu and lazy command palette passed. Authenticated pages, Preferences and Sessions APIs, and QR PNG returned private/no-store.
- Hosted: two temporary synthetic accounts passed QR owner access, login return, rejection of the second account and retired code, new code access, modal, exact URL PNG, label, calibration add and profile edit. Direct user-scoped reads and updates from the other account could not access the machine or its calibration. Temporary accounts were deleted.
- Production build, TypeScript and 13 Node tests passed. UNVERIFIED: actual inbox email delivery, physical hardware, physical printing and scanning, production-host performance, and formal assistive-technology and contrast audit.

Production Chrome lab comparison at 1280 px. Fresh contexts, same host and script, reduced motion, 450 ms observation after load. JS is total network transfer in KiB for observed JavaScript resources. Dashboard, Machine overview and Login use medians from three runs; other routes use one run. LCP is milliseconds; network variance applies. This is a browser lab measurement rather than a Lighthouse score.

| Route | JS before | JS after | LCP before | LCP after | CLS before / after |
| --- | ---: | ---: | ---: | ---: | ---: |
| / | 272.7 | 282.3 | 156 | 96 | 0 / 0 |
| /sensors | 289.1 | 283.5 | 140 | 108 | 0 / 0 |
| /predictions | 289.1 | 288.1 | 108 | 104 | 0 / 0 |
| /sessions | 289.1 | 283.3 | 192 | 128 | 0 / 0 |
| /reports | 289.1 | 281.5 | 128 | 140 | 0 / 0 |
| /models | 289.1 | 280.6 | 152 | 128 | 0 / 0 |
| /calibration | 289.1 | 283.4 | 120 | 160 | 0 / 0 |
| /machine | 270.6 | 281.3 | 496 | 364 | 0 / 0 |
| /machine?tab=reports | 271.7 | 282.4 | 436 | 396 | 0 / 0 |
| /machine?tab=calibration | 270.6 | 281.3 | 484 | 368 | 0 / 0 |
| /machine?tab=details | 271.7 | 282.4 | 484 | 484 | 0 / 0 |
| /settings | 289.1 | 283.3 | 300 | 292 | 0 / 0 |
| /settings/profile | 270.0 | 279.5 | 260 | 324 | 0 / 0 |
| /about | 289.1 | 273.5 | 112 | 112 | 0 / 0 |
| /workspace | 269.8 | 289.2 | 196 | 204 | 0 / 0 |
| /login | 200.0 | 149.6 | 108 | 116 | 0 / 0 |
| /forgot-password | 200.0 | 149.6 | 120 | 96 | 0 / 0 |
| /verify-email | 194.2 | 143.8 | 104 | 112 | 0 / 0 |
| /reset-password | 200.0 | 149.6 | 104 | 104 | 0 / 0 |
| /print/MNT-0248 | 212.5 | 214.6 | 116 | 140 | 0 / 0 |

Login transferred 25.2% less JS. Machine overview removed one database round trip and recorded lower local LCP. Dashboard and Machine each transferred roughly 10 KiB more JS. The first split-route experiment pulled extra prefetch chunks; disabling eager header prefetch reduced that overhead. The table includes remaining transfer and timing regressions.

### Run 5 - Security, integration readiness and release

- The master prompt file was empty. Followed the requested Phases 7, 10, 11, 12, 13 and 14 in C:/moment-work.
- Security: production per-request CSP script nonces, explicit action-origin rejection, and an app password-login limit per hashed email. Reviewed grants, RLS, caching, validation and logs. Kept ordinary/demo account flows and the existing QR ownership contract. See SECURITY_AUDIT.md for residual risks.
- Integration: owner-scoped one-time device key generation, rotation and revocation. The database stores hashes in a private RLS table. Device ingestion limits and deduplicates submissions, verifies the key before storing source=device, and uses server receipt time. Prediction returns model-not-connected for valid owner requests. No physical hardware or ML was connected.
- Clean frozen install, 15 unit tests, TypeScript, production build, and production Chrome route matrix. Dependency audit reported zero known advisories at run time; no lint script configured.
- Hosted migration passed rollback-based checks and was applied to the test project. Two confirmed synthetic accounts passed RLS and route isolation and QR checks, with valid/wrong/revoked device keys, rotation, idempotency, size validation and model placeholder authorization. Release test users were removed. See TEST_REPORT.md for the local/hosted split and unverified items.
- Secret scan reported zero matches in local Git history, working source and browser artifacts. The ignored .env.local was the expected credential location. The source ZIP is exported from the local commit without environment secrets, generated files or Git metadata.

### Mobile navigation: fixed position

- Root cause: the page entrance animation left a transform on the mobile nav ancestor, changing the containing block for position:fixed. On mobile, entrance motion now runs on page content only. The bottom pill is fixed without a slide, uses safe-area insets and an explicit height with matching page clearance, and remains below modal overlays.
- Mobile More remains active on section and nested Machine/Settings pages. The dialog closes on link selection, Escape and outside touch, traps focus, and returns focus to More. Reduced-motion behavior and the desktop breakpoint are preserved. There is no separate toast layer in the current app.
- Production Chrome device emulation passed 20 width/orientation/theme configurations across Dashboard, Reports, all four Machine tabs and Settings. At 360, 375, 390 and 430 px, compared nav rectangles during scroll and touch gestures and confirmed QR overlay layering. Short views were given an inert spacer during scroll checks. At 768 px, the existing desktop nav remained visible. No console or hydration errors or horizontal scroll were observed. Screenshots are in .moment-check/mobile-nav.
- TypeScript, all 15 Node tests, and production build passed. UNVERIFIED: real iPhone Safari and Android Chrome behavior, including physical browser chrome and nonzero safe-area insets. No auth or demo-login changes.

### Password signup and cyan selection accent

- Removed the active OTP form and resend action. A valid Supabase signup or password-login session follows the existing safe return path; a signup without a session shows a message and leaves the user signed out. The old verification URL redirects to password sign-in. Demo, recovery and the RLS schema were preserved.
- Hosted Auth settings reported Email enabled and Confirm email enabled. The hosted setting was left unchanged. For immediate signup, turn Confirm email off under Authentication > Sign In / Providers > Email and use a fresh browser to confirm signup and refresh reach the Dashboard.
- Applied #B1EBF3 through shared selection tokens to navigation and Machine tabs. Light uses cyan fill and dark text; Dark uses cyan foreground and indicator with a tinted fill. Brand and status colors were preserved.
- Chrome confirmed real hosted password login, refresh, logout, protected pages, Demo access, and an actual Supabase-generated recovery callback through reset and re-login. A mocked user-without-session response could not enter the Dashboard. Two synthetic accounts passed owner QR and other-account QR/database isolation, and the test users were removed.
- TypeScript, 15 unit tests and production build passed. Desktop and mobile theme checks and dashboard screenshots are under .moment-check/password-accent. UNVERIFIED: native hosted signup with Confirm email off and recovery inbox delivery. Changes stayed local for review.
