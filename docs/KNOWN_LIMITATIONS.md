# Known limitations

- This is a research prototype. There is no clinical validation, physical ESP32 deployment or functioning ML model. Credential verification confirms receipt, not sensor accuracy.
- Device secrets are shown once to an authorized owner. The server only stores hashes. Device-side provisioning and safe storage remain the operator's responsibility.
- Account, QR and demo request limits are process-local; Supabase Auth and research database limits provide separate protection. Device ingestion limits are persisted in PostgreSQL. Direct API capacity, distributed abuse prevention and public deployment have not been load-tested.
- The app uses a per-request production script nonce. It renders app pages dynamically and retains inline CSS compatibility for chart sizing and animation. Re-measure real host performance after deployment.
- Local Chrome validates browser behavior. Actual email delivery to a mailbox, mobile camera scanning, physical printing, and real sensors require owner-side testing.
- A source ZIP contains configuration variable names only. Supabase data, API keys and private Auth email settings remain external.
