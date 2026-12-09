# Security audit

## Run 5 controls and evidence

| Area | Check |
| --- | --- |
| Dependencies | Frozen install passed in a clean local directory. pnpm audit reported zero published advisories at run time. The result does not cover unknown vulnerabilities, application logic, or runtime configuration. No lint script was configured. |
| XSS and CSP | Reviewed app sources for raw HTML rendering and browser URL handling. Production HTML uses an enforced request-specific script nonce, strict-dynamic, and no inline/eval script exemptions. Development retains Next dev tooling allowances. Inline CSS remains necessary for styled chart and motion attributes. No Report-Only policy was found in the baseline checkout. |
| Clickjacking and headers | Production HTTP responses were checked for frame-ancestors none, X-Frame-Options DENY, nosniff, HSTS, referrer policy and permissions policy. HTTPS is required on a public host for browser HSTS enforcement. |
| CSRF | Non-API POST actions now reject missing and foreign Origin and cross-site browser requests. Next also performs its own Server Action Origin check. JSON APIs limit content type and use origin checks where cookie authentication is used. The device API authenticates with an explicit bearer key and reads no browser cookies. Use a trusted reverse proxy only with the deployment configuration. |
| Auth and cookies | The login entry point now limits attempts per hashed email per worker; signup, OTP, demo and QR use bounded process-local limits. GoTrue limits and database research write limits provide separate controls. Production Supabase cookies are HttpOnly, Secure and SameSite=Lax. Auth and demo account flows otherwise remain unchanged. |
| Access control | Parameterized Supabase queries and RPC payloads bind identifiers. Hosted SQL confirmed RLS on eight public app tables and no anonymous SELECT grants. Two temporary confirmed synthetic accounts verified machine, report, calibration and reading isolation and QR denial. Ordinary clients cannot directly invoke device ingestion. |
| Device keys | The owner and non-demo check runs in the database. Private RLS table stores a SHA-256 digest of a 256-bit random bearer. Generation displays plaintext once to its owner. The server passes only the hash to the database. Rotation/revocation invalidates old keys. A transaction limits accepted key attempts to 60 per machine per window and deduplicates repeated reading IDs. |
| Data handling | Authenticated pages, private APIs and QR assets use private/no-store. Server failures use fixed messages. Git history/workspace and browser artifact scans tested the installed demo password and service-role key as exact strings and also checked credential patterns. Zero matching history, working-source and browser-artifact files. The ignored environment file is the expected credential location. |

## Residual risk

This was a targeted audit, with no public penetration test or distributed abuse/load test. Login, OTP, signup, demo and QR app gates are per process. The database intake gate applies to authenticated device attempts. Configure host request limits and monitoring before public deployment. A stolen device key can send data until it is revoked. Nonces force dynamic page rendering; verify the policy on the real CDN and host. The dependency and token-pattern scans do not prove the absence of every possible vulnerability or secret. Real hardware and medical validation are out of scope.
