# Convert the existing MOMENT demo identity

The former fixture keeps its Auth UUID, verified email, application rows and ownership. The conversion changes the profile to `Main Account`, rotates the password, removes demo metadata, and revokes the existing Auth sessions, pending Auth tokens, MFA factors and machine device keys. Old device connection badges are cleared. Re-enrol factors and provision machine keys after conversion. The login page accepts a normal email and password.

## Deployment and operator workflow

1. Use a disposable Supabase project to apply the migrations and run `supabase/tests/main_account_conversion.sql`. Confirm that the owner-controlled inbox is the existing fixture's verified email. If it is a shared or disposable mailbox, stop and arrange a verified email transition for the same Auth UUID with the project administrator. The converter requires an email-only identity without linked providers.
2. Back up the target project and confirm its URL. Apply the observation and telemetry migrations and then `20261210000100_main_account_conversion.sql` before deploying the updated site. Remove the public demo environment variables from the website deployment. Maintain the Supabase publishable key and the server-only service-role key for device ingestion.
3. From a private administrator process configured with the target Supabase URL, publishable key and service-role key, run a preflight using the exact existing Auth user UUID and confirmed email. Then set `MOMENT_MAIN_PASSWORD` privately for that process to a new password-manager-generated password of 20–72 UTF-8 bytes and run with `--apply`. Keep passwords, key values and hashes out of command-line arguments, repository files and logs.

   ```text
   node scripts/convert-main-account.mjs --account-id AUTH_UUID --email CONFIRMED_EMAIL
   node scripts/convert-main-account.mjs --account-id AUTH_UUID --email CONFIRMED_EMAIL --apply
   ```

   The CLI checks that the new password fails against the prior fixture, hashes it locally with bcrypt, calls a service-only transaction, then verifies a fresh password session and the unchanged user UUID. If execution fails or loses its connection after submitting the transaction, check the Auth user's conversion metadata before repeating it.
4. Verify that a pre-conversion access token cannot read or write any MOMENT resource, cannot manage a device key, and cannot refresh. Verify password login, retained owned rows, owner CRUD for machine and calibration records, session access, and denial of cross-account access. Users can still recover the account using the verified mailbox and then sign in with the new password.
5. Register the physical ESP32 under the converted owner or select its existing real machine. Do not reuse the synthetic fixture machine for real bench data. Generate a new device key from **Machine → Details / QR** and enter it privately in the USB gateway. Use the updated gateway over HTTPS. Check the authenticated receipt, device-backed Overview, bench warning history and optical model status. The in-range optical model estimates a bench flow score. The future-volume API still requires a compatible model, and clinical PPH prediction remains unavailable.

The conversion adds a restrictive RLS condition for the converted account. A session must exist in Supabase Auth, belong to the same identity, originate after cutover and carry a fresh password AMR claim. The same guard applies to device-key management and account-deletion RPCs. Application resource ownership and device-reading provenance retain their existing policies. The service-role key stays server-side. A separate limited recovery gate is only used by the password reset action after its recovery-cookie check.

The converted owner can update an owned research session with `PATCH /api/sessions/{id}` and JSON `{"research_code":"NEW-CODE"}`. `DELETE /api/sessions/{id}` requires JSON `{"confirm":true}` and removes the owned session and its dependent research readings. Device-origin readings stay immutable through the user-facing API.

## Implementation and verification record

| Area | Updated files |
| --- | --- |
| Browser authentication and profile | `app/auth/actions.ts`, `app/login/page.tsx`, `app/settings/profile/page.tsx`, `components/auth/login-panel.tsx`, `lib/supabase/server.ts`, `lib/supabase/demo-provision.mjs`, `instrumentation.ts` |
| Operator and database controls | `scripts/convert-main-account.mjs`, `package.json`, `pnpm-lock.yaml`, `supabase/migrations/20261210000100_main_account_conversion.sql` |
| Session API and live processing | `app/api/sessions/[id]/route.ts`, `scripts/Connect-MomentEsp32.ps1`, `lib/integrations/contracts.ts`, `lib/integrations/bench-flow-model.ts`, `components/overview/live-overview.tsx` |
| Contracts, deployment and regression tests | `docs/MAIN_ACCOUNT_CONVERSION.md`, `docs/DEPLOYMENT.md`, `docs/HARDWARE_INTEGRATION.md`, `docs/schemas/machine-integrations.schema.json`, `tests/machine-integrations.test.mjs`, `supabase/tests/main_account_conversion.sql` |

- Next.js production build and 21 Node tests passed. Four SQL regression suites passed in disposable PostgreSQL with test Auth claims. The conversion suite covers rejected old sessions, retained records, owner CRUD, key provisioning, device receipt, and account isolation.
- The localhost Next.js integration submitted a real ESP32 USB snapshot through the device-key route into disposable PostgreSQL. The converted-account fixture could view the receipt. The optical delta was outside the learned input range and the flow score was unavailable. A separate synthetic in-range payload exercised optical scoring and the bench warning history.
- The hosted account, credentials, and production database require an authorized project administrator to execute the cutover. Production Supabase Auth, device posting, deployment and clinical prediction remain unverified.
