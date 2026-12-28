# VATTAMS Abacus Beads Championship

Standalone online Japanese Soroban competition platform.

## Isolation and deployment rules
- This repository is independent of VATTAMS Academia.
- Do not import Academia application code, Firebase projects, student records, course data, Supabase projects, storage buckets, credentials, or deployment configuration.
- The only active Supabase project for this application is `barghfaltgyopknnxmsv` (`vattams-abacus-championship`, `ap-south-1`). The previous project ref `lqzdyegfhpinmoiyrtur` is retired for this app and must not be used.
- Keep official question sets, answer keys, scoring internals, and unreleased competition content private.
- Karthika's prior review/approval of the R2 official bank was confirmed by the owner and recorded in the private database; do not re-open that approval request.
- Active development branch: `feat/abacus-standalone-app`. Do not merge to `main` without explicit owner permission.
- Cloudflare Pages is the only intended deployment target; do not deploy to Vercel.

## Current frontend foundation
- React 19 + TypeScript + Vite.
- Responsive dark navy / metallic gold championship identity.
- Participant sign-in uses Supabase email OTP and the publishable browser key only.
- Registration portal uses authenticated Edge Functions and does not write directly to the private schema.
- Exam, registration, results and certificates remain disabled until the remaining release gates are verified.

## New Supabase project — verified 28 Dec 2026
- Project: `vattams-abacus-championship`
- Ref: `barghfaltgyopknnxmsv`
- Region: `ap-south-1`; status: `ACTIVE_HEALTHY`; PostgreSQL 17.12.
- 17 migrations applied.
- Active Edge Functions: `abacus-registration-intent` v6, `abacus-guardian-consent` v7, `abacus-exam-engine` v6 and `abacus-admin-workflow` v21.
- `abacus` is a private schema. The `anon` and `authenticated` roles have no schema usage or question-bank SELECT access; access is server-mediated.
- The old project is not an authorized fallback or recovery target.

## R2 competition data loaded
- Competition: `vattams-abacus-championship-r2`; status remains `draft`.
- Four non-overlapping age bands, 30 official questions each:
  - Up to age 8 — 12 min 30 sec.
  - Ages 9–12 — 15 min.
  - Ages 13–15 — 20 min.
  - Ages 16+ — 22 min 30 sec.
- 120 official questions are stored as `approved`; Karthika's user ID is recorded in `approved_by` based on owner confirmation.
- 120 practice-pilot questions are stored separately as `retired` archive content, so they cannot enter the official exam selection.
- 240 answer keys are held in the private `abacus.answer_keys` table. They are not included in participant question payloads.
- Arithmetic and option/key checks passed for all 240 official and practice items. No missing keys, malformed question IDs, arithmetic mismatches or key/option mismatches remained after validation.
- Uploaded pilot records were imported as anonymized aggregates for 16 students across all four age bands. Student names were not copied into the production database.
- Karthika's account is `admin` / `account_creator`. It can submit staff/participant account requests; only `super_admin` can approve or reject them.

## Remaining release gates
- Competition status is `draft`; age cut-off date, registration window and event start/end times are unset. Do not open registration or exams until the actual event dates and age cut-off are configured.
- The uploaded pilot sheets show score/time results; no individual per-question response sheets were found in the available uploads. Do not fabricate individual responses.
- Publish the complete privacy notice and final guardian-consent wording before collecting real student data.
- Supabase Auth leaked-password protection is currently disabled and must be enabled in the Supabase Dashboard.
- Four foreign-key indexes are flagged as performance improvements. Thirteen unused-index notices are informational; do not remove indexes without workload evidence.
- Sixteen RLS-enabled/no-policy notices are intentional for the private server-mediated schema; do not add broad browser-role policies to silence them.
- Confirm Cloudflare Pages production variables use the new project URL and its publishable key only:
  - `VITE_ABACUS_SUPABASE_URL=https://barghfaltgyopknnxmsv.supabase.co`
  - `VITE_ABACUS_SUPABASE_PUBLISHABLE_KEY` = the new project's publishable key.
- Confirm `ABACUS_ALLOWED_ORIGINS` includes the actual production domain, then test sign-in, guardian consent, account workflow, timed exam, reconnect, scoring, moderation and results on the deployed domain.
- Confirm Cloudflare Pages production branch, deployment SHA, custom domain, SPA routing and rollback.

## Client configuration and secrets
- Browser variables: `VITE_ABACUS_SUPABASE_URL` and `VITE_ABACUS_SUPABASE_PUBLISHABLE_KEY` only.
- Never place Supabase service-role or secret keys in Vite variables, browser bundles, Git history or chat.
- Never paste Cloudflare API tokens into chat or commit them. Configure deployment credentials in Cloudflare's secure dashboard/secret store.
- Cloudflare Pages build: `npm run build`; output directory: `dist`.
- After changing these Cloudflare Pages variables, trigger a fresh production build from the latest `main` branch so Vite embeds the updated values.

## Repository validation commands
- `npm run typecheck`
- `npm run build`
- `npm run test:question-redaction`
- `npm run test:abacus-snapshot-contract`
- `npm run preflight:release` — read-only release preflight; it should remain blocked until all external release gates are verified.

No real registration, live exam, results publication or certificate issuance is authorized by the database seed alone. No merge to `main` or production deployment is implied by this documentation change.
