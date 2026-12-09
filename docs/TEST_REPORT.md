# Test report

## Local build and production Chrome

- Clean install with the frozen lockfile, TypeScript, 15 Node tests, production build and registry audit.
- Production HTTP headers, per-request nonce, no inline/eval production script, and real session cookie properties. Checked denial of a foreign-origin POST and cookie-authenticated prediction origin validation.
- 176 Chrome checks across 22 route views, light/dark, widths 375, 768, 1280, 1920. No observed horizontal overflow, browser errors or hydration warnings in that matrix. Keyboard controls and reduced-motion behavior passed. Private pages, data APIs and QR images were checked for no-store.
- The valid device, wrong key, absent key, rotation, revoked key, oversized body, spoofed source field and duplicate reading paths were exercised via the local production app backed by hosted Supabase. A synthetic POST produced the verified connection state. The placeholder returned MODEL_NOT_CONNECTED only to the authorized machine owner.
- Generated PDFs for a synthetic machine report, synthetic session report and QR label and confirmed simulated-use provenance was shown on the reports.

## Hosted Supabase

- Ran the device migration in a rollback-based SQL test, then applied it to the hosted test project.
- Verified valid/wrong/revoked keys, persisted 60-attempt budget, idempotent retry, device provenance and unauthorized owner actions in SQL.
- Verified RLS and anonymous grants for each public app table and the private key table. Two temporary users verified machine, report, calibration and reading isolation, QR signed-out return and signed-in owner/second-account behavior. Confirmed that temporary release accounts were removed.
- No model, real hardware or live service beyond the existing hosted test project was provisioned.

## UNVERIFIED

Actual device wiring, real sensor accuracy, live ML, successful inbox OTP or password-reset delivery, public proxy/CDN behavior, physical print and phone camera scans, a real-time 60-second stale cutoff in Chrome, distributed rate-limit saturation, full endpoint-by-endpoint penetration testing and post-release performance.
