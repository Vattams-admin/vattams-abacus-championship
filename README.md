# VATTAMS International Abacus Championship 2027

Standalone international-standard online Japanese Soroban competition platform.

## Project rules
- Develop directly on the `main` branch. Do not create feature branches.
- This repository is independent of VATTAMS Academia.
- Use only Supabase project `barghfaltgyopknnxmsv` (`vattams-abacus-championship`, `ap-south-1`). The retired project `lqzdyegfhpinmoiyrtur` must never be accessed or modified.
- Keep the approved official question bank, answer keys, scoring internals and unreleased competition content private.
- Do not deploy to Vercel. Cloudflare Pages is the deployment target; production deployment is performed manually by the owner.
- Do not claim production deployment from a GitHub commit or successful CI run.

## Competition facts
- Competition date: **14 February 2027**.
- Country: India.
- Total competition fee: **₹1,198**.
- Pre-booking payment: **₹399**, included in the total.
- Balance payment: **₹799**, payable before hall-ticket issuance.
- Guardian is the payer and guardian name must remain distinct from participant/child name.
- Supported languages: English, Tamil, Hindi, Telugu, Kannada and Malayalam.

## Application roles and portals
- Participant, Guardian, Competition Admin and Super Admin entry points are supported.
- Staff permissions are enforced by backend role checks; hiding a button is not authorization.
- Super Admin and Competition Admin have separate role-aware admin dashboards.
- Guardian portal presents guardian identity and linked participant information; participant portal presents the child's identity.
- Do not add a question-bank management interface unless explicitly requested.

## Implemented workflows
- Registration and guardian-consent flows use authenticated Edge Functions; browser clients do not write directly to the private `abacus` schema.
- Admin command centre includes workflow readiness, operational queues, role-aware reports, date filters, CSV export and print/PDF reporting.
- Payment reconciliation distinguishes ₹399 pre-booking and ₹799 balance payments, including verified/pending/rejected states and mismatch checks.
- Result moderation supports approval, withholding, correction, revocation and controlled publication with audit events.
- Hall-ticket issuance requires approved eligibility, confirmed registration, assigned batch, verified ₹399 pre-booking and verified ₹799 balance.
- Attendance supports ticket-number check-in with idempotent recording and audit events. A camera/QR scanner is not yet part of the check-in flow.
- Exam control room shows attempt/session metadata and stale-heartbeat alerts without exposing questions or answer keys.
- Guardian portal includes practice progress, practice history, weak areas, reminders, hall-ticket information and certificate downloads when available.
- Certificate workflow supports admin issuance of private PDF certificates with QR verification links, public verification and revoked/not-verified states. Public verification exposes only safe certificate details.
- Service-worker notification clicks are restricted to the same site; individual certificate verification URLs are excluded from search indexing.

## Official question data protection
- The approved R2 official question bank contains 120 questions across four age groups.
- Answer keys are stored separately in the private schema and must never be included in participant payloads, public pages, logs, analytics or admin operational summaries.
- The retired practice-pilot bank must not be used as official exam content.
- Never fabricate exam attempts, participant responses, results, attendance or certificate records.

## Remaining release and operational gates
- Competition configuration remains in draft until the owner confirms and configures the age cut-off, registration window and event start/end times. Do not open registration or exams prematurely.
- Publish the final privacy notice and guardian-consent wording before collecting real participant data.
- Enable Supabase Auth leaked-password protection in the Supabase Dashboard.
- Complete production-domain checks for sign-in, guardian consent, staff account workflow, timed exam, reconnect, scoring, moderation, result publication, payment reconciliation, hall-ticket issuance and attendance.
- Complete end-to-end certificate issuance and QR verification after real eligible results have been published. No real published results or issued certificates should be assumed.
- Push notification delivery sender/backend remains pending. VAPID configuration is intentionally deferred until the owner requests it.
- Verify Cloudflare Pages production branch, environment variables, deployment SHA, custom domain, SPA routing and rollback. The owner performs the production deployment manually.

## Supabase and client security
- Active project: `barghfaltgyopknnxmsv`; region: `ap-south-1`.
- Schema `abacus` is private and accessed through server-mediated functions.
- Browser variables only:
  - `VITE_ABACUS_SUPABASE_URL=https://barghfaltgyopknnxmsv.supabase.co`
  - `VITE_ABACUS_SUPABASE_PUBLISHABLE_KEY` = the project's publishable key.
- Never put service-role keys, secret keys, VAPID private keys or Cloudflare API tokens in Vite variables, source code, Git history or chat.
- Configure server secrets only in the appropriate secure dashboard/secret store.
- Cloudflare Pages build command: `npm run build`.
- Cloudflare Pages output directory: `dist`.

## Validation
Run these checks before release:
- `npm run typecheck`
- `npm run build`
- `npm run test:question-redaction`
- `npm run test:abacus-snapshot-contract`
- `npm run preflight:release`

A successful CI run validates repository checks; it does not replace production-domain testing, external release gates or the owner's manual Cloudflare Pages deployment.
