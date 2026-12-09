# MOMENT AI – Project Structure Guide

## 1. Main Project Folders

| Folder | Purpose |
|---|---|
| app/ | Next.js pages, layouts and routes |
| components/ | Website UI and feature components |
| data/ | Synthetic demonstration fixtures |
| lib/ | Shared utilities and helper functions |
| lib/supabase/ | Server Supabase client, configuration, and safe redirect rules |
| lib/research/ | Saved-session validation and database queries |
| supabase/migrations/ | PostgreSQL schema and account ownership rules |
| public/ | Images, logos, icons and static assets |
| docs/ | Project documentation |
| tests/ | JavaScript validation and application security tests |
| supabase/tests/ | Transactional database policy tests |
| node_modules/ | Installed dependencies (generated) |
| .next/ | Next.js build and development cache (generated) |

## 2. Components Organization

| Folder | Responsibility |
|---|---|
| about/ | About section |
| auth/ | Sign-in, sign-up and password reset forms |
| calibration/ | Calibration interface |
| layout/ | Main layout, navigation and session context |
| models/ | Model-related UI |
| overview/ | Dashboard overview and charts |
| predictions/ | Prediction interface and charts |
| reports/ | Reports interface |
| sensors/ | Sensor monitoring interface |
| sessions/ | Session management and charts |
| settings/ | Application settings |
| ui/ | Reusable UI components |

## 3. Important Rules

- Keep Next.js routes inside app/.
- Keep reusable components inside components/ui/.
- Keep feature-specific components inside their respective folders.
- Keep shared helper functions inside lib/.
- Keep static assets inside public/.
- Keep demo data inside data/.
- Store project documentation inside docs/.

## 4. Development Rules

- Do not change existing UI or branding without approval.
- Do not move files without checking their imports.
- Do not delete files without verifying their usage.
- Preserve existing routes and functionality.
- Keep AI/ML and hardware integration separate from website security work.
- Run TypeScript and production build checks after structural changes.

## 5. Project Scope

MOMENT AI is a maternal-health research prototype.
Website security and maintainability are handled separately from AI/ML and hardware integration.

## 6. File inventory

The verified pre-change source backup is `moment-ai-before-hardening.zip`. The former Next.js config backup, old audit report and unused browser Supabase client are archived under the ignored `.moment-check/archived/` directory. Vercel Analytics was unused and removed from the manifest and lockfile. Existing public asset URLs and feature routes were kept.

## Run 5 additions

app/api/machines/[id] contains device intake and the prediction placeholder. app/machines/device-key-actions.ts contains owner key administration. lib/integrations contains wire contracts, limited body parsing and the server-only intake client. docs/schemas contains the companion schema. The new migration puts key hashes and rate counters in the private moment_private schema.
