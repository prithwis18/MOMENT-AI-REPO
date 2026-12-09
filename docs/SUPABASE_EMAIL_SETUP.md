# Supabase email and password setup

## Verify email at signup

1. In the target project under **Authentication > Sign In / Providers > Email**, keep Email and **Confirm email** enabled.
2. Set the Site URL to the production HTTPS origin and add its exact callback, e.g. https://moment-research.vercel.app/auth/confirm, to the Redirect URLs. The app includes a safe return path in email links. Verify that a confirmation email points to this origin.
3. In the Confirm signup template, the cross-device confirmation link is {{ .RedirectTo }}&amp;token_hash={{ .TokenHash }}&amp;type=email. Keep the recovery template separate.
4. Configure custom SMTP below. Then use a fresh controlled mailbox, open the signup confirmation link, and verify that the Dashboard loads and remains signed in on refresh.
5. If Supabase reports over_email_send_rate_limit, check **Authentication > Rate Limits** and the SMTP provider sending limits. Avoid repeated signup retries until the applicable limit resets.

## Keep password recovery working

In **Authentication → URL Configuration**, set **Site URL** to the app origin, e.g. `http://localhost:3000`, and allow the matching `/auth/confirm` callback URL. Add the deployed site's exact origin and callback as applicable. Keep the Reset password email template's `{{ .ConfirmationURL }}` link. The app binds a successful recovery callback to its reset session. Keep SMTP configured for email delivery regardless of the signup confirmation setting.

## Configure custom SMTP

In **Authentication → SMTP Settings**, enable custom SMTP and enter the dedicated sender address, display name, host, port, username and password. Supabase's default email sender is restricted and should not be relied on for sending to arbitrary Gmail inboxes.

| Provider | Host | Port | Username | Password |
| --- | --- | --- | --- | --- |
| Resend | `smtp.resend.com` | `587` | `resend` | Enter the Resend API key directly in the Dashboard |
| Gmail | `smtp.gmail.com` | `587` | Full sender Gmail address | Enter a Google App Password directly in the Dashboard |

- **Resend:** Verify your sending domain in Resend, configure its DNS records, and use a sender on that verified domain. Create an appropriate sending API key for SMTP.
- **Gmail:** Enable Google 2-Step Verification and create an App Password if your account policy allows it. Use the corresponding Gmail account as the sender. Choose Resend if App Passwords are unavailable.
- Save, verify sender and rate-limit settings, then test password recovery with a mailbox you control. Keep SMTP secrets in the provider and Supabase Dashboard only.

References: [Supabase email templates](https://supabase.com/docs/guides/auth/auth-email-templates), [Supabase custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp), [Resend SMTP](https://resend.com/docs/send-with-smtp), [Google App Passwords](https://support.google.com/accounts/answer/185833).

## Release check

Test password signup and send a password recovery message to a mailbox you control after deployment. Production CSP does not change Supabase email templates or SMTP configuration. Keep the exact production callback allowlisted and keep SMTP credentials outside the repository. Actual inbox delivery was not exercised during Run 5.
