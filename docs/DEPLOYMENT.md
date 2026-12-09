# Deployment

## Configure the host

1. Create a Node.js Next.js project on the host. Use this project as the root directory. Install with pnpm install --frozen-lockfile and build with pnpm build. Keep test and production Supabase projects separate.
2. In the host's production environment settings, enter NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY from the target Supabase project. Enter the dedicated demo's DEMO_EMAIL and DEMO_PASSWORD as server-side variables. Set SUPABASE_SERVICE_ROLE_KEY server-side if the deployment needs to provision or repair the demo. Use the same project for all Supabase credentials. Keep private values out of source, deployment logs and browser variables.
3. Optionally set APP_BASE_URL to the exact public HTTPS production origin with no path. If the host is Vercel and APP_BASE_URL is unset, enable automatic system environment variables so VERCEL_PROJECT_PRODUCTION_URL supplies the production hostname. A custom reverse proxy can use APP_TRUST_PROXY=1 only if the app cannot be accessed around the proxy and the proxy replaces incoming X-Forwarded-Host and X-Forwarded-Proto with single, validated values. Prefer explicitly configuring APP_BASE_URL on other hosts. Development defaults to http://localhost:3000.
4. Apply the repository's Supabase migrations to the target project. Provision the demo from a privileged server environment pointing to that same project if it should be available. Never reuse the local .env.local file as a production secret bundle.

## Configure Supabase Auth

1. Open **Authentication > URL Configuration** in the target Supabase Dashboard.
2. Set **Site URL** to the public HTTPS deployment origin, for example https://moment.example.com.
3. Add the exact **Redirect URL** https://moment.example.com/auth/confirm, replacing the example hostname with the actual deployment domain. Keep localhost callbacks on the test project as needed. Avoid wildcard production callbacks.
4. Under the Email provider, disable Confirm email to allow immediate password signup. Configure a working SMTP sender for password recovery using [Supabase email setup](SUPABASE_EMAIL_SETUP.md).

## Post-deploy checks

- Open **Machine > Details / QR** and confirm the displayed origin matches the public HTTPS domain and the local-network warning is gone.
- Open **Quick access QR**, download the PNG, and open **Print label**. Scan each freshly rendered QR with a phone. It should encode only the public origin and /m/<public_code>.
- Scan as a signed-in owner and while signed out. The owner should get the exact Machine page, and a signed-out user should return there after sign-in. A different account should get the same generic denial as an invalid code.
- Machine rows store the opaque code. Changing the host requires no code rotation. A previously downloaded PNG or physical label keeps the URL encoded at the time it was produced, so replace any label printed with a local hostname or an old domain. Retained public domains may serve a redirect for their existing labels.
- Exercise demo sign-in, password signup, returning-user login, and password recovery using the deployed URL and a controlled test mailbox.

Reference: [Vercel system environment variables](https://vercel.com/docs/environment-variables/system-environment-variables).

## Device intake and CSP

Apply the new device readings migration to the target Supabase project before deploying. SUPABASE_SERVICE_ROLE_KEY is needed for server-side intake, and remains optional when intake and demo provisioning are unused. Production renders the app with a new script nonce per request. Do not cache or rewrite HTML responses at the CDN or override the app CSP. Verify hydration and headers at the actual host. See [hardware integration](HARDWARE_INTEGRATION.md).
