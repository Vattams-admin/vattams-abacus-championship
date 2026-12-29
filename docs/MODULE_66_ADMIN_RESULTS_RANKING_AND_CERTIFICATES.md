# Module 66 — Admin Result Moderation, Age-wise Ranking & Certificate Release

**Branch:** feat/abacus-standalone-app  
**Deployment:** Cloudflare Pages + the dedicated Abacus Supabase project only  
**Status:** implementation specification; not deployed

## Existing schema confirmed

The core migration already defines private `abacus.result_publications` and `abacus.certificates` tables. Both have RLS enabled and direct access revoked from public, anon and authenticated roles. A result publication is linked to one registration and one exam attempt, stores the approved score and rank, and records the approving staff account. A certificate is linked to exactly one publication and has a unique certificate number and private object path.

The current admin Edge Function supports competition configuration and registration eligibility review only. It does not yet expose result review/publication or certificate issuance actions. The current Admin Console likewise has no results moderation screen.

## Required workflow

1. An exam attempt is scored server-side and remains withheld. The participant must not see an unmoderated score or rank.
2. Admin loads only completed/scored attempts for one competition, with age-group and eligibility context. Answer keys and private snapshots must never be returned.
3. Admin reviews each result. Only authorized competition admins/super admins may approve, withhold, correct or revoke. Reviewer identity, timestamp, reason and before/after values must be audited.
4. Ranking is calculated independently inside each age group, using approved scores only. Equal scores share the same rank; the next rank is competition rank (1, 1, 3). Unapproved/withheld/revoked attempts are excluded.
5. Publication is a separate explicit action after moderation. Public results expose only approved display name (or configured privacy-safe participant label), age group, score, rank and publication status. Never expose email, DOB, guardian details, internal IDs, response payloads or answer keys.
6. Certificate issuance is allowed only for a published, non-revoked result. Certificate numbers are unique and verifiable. The file/object remains private; verification returns validity and minimal public details, not the stored PDF path.
7. Corrections/revocations must invalidate or revoke the related certificate and preserve an immutable audit trail. Never silently overwrite an issued certificate.

## API / database implementation checklist

- Add server-only RPCs for listing moderation candidates, approving/withholding/correcting/revoking a result, publishing a competition's age-group results, issuing a certificate, and verifying a certificate.
- Derive staff identity from the verified Supabase JWT in the Edge Function. Never accept actor IDs, roles, scores, ranks or certificate numbers supplied by the browser as authority.
- Enforce role checks in both Edge Function and database RPC. Keep privileged functions in the private `abacus` schema, revoke execution from public/anon/authenticated, and grant only to service_role.
- Compute scores and ranks from immutable attempt snapshots and server-stored scores. Ignore client-submitted score/rank values.
- Use deterministic ordering: score descending, then submitted_at ascending, then a stable internal tie-breaker. Rank ties by score only, using dense ordering semantics specified above (competition ranking).
- Make publication idempotent and transactional. Prevent duplicate publication/certificate issuance under concurrent requests.
- Add audit events for every moderation decision, publication, certificate issuance and revocation.
- Add RLS/private-storage checks and ensure public verification cannot enumerate certificates.
- Add automated SQL tests for role denial, wrong competition, wrong age group, duplicate publication, concurrent publication, tied scores, withheld results, revoked results, certificate replay and privacy leakage.

## UI implementation checklist

- Add an Admin Results section with competition and age-group filters, scored-attempt queue, score breakdown and moderation notes.
- Provide explicit Approve / Withhold / Correct / Revoke actions with confirmation and mandatory reason where applicable.
- Add a separate Publish Results action; do not auto-publish when a score is calculated.
- Show age-wise rank preview before publication and clearly label it unpublished.
- Add certificate issuance and verification status after publication.
- On the student dashboard, reveal only the participant's own result after publication.

## Release gates

- Verify the live migration history and existing schema on the exact authorized Supabase project before applying any migration.
- Deploy the matching Edge Function only after database migration and tests pass.
- Run authenticated mobile/browser E2E tests for every role and every moderation path.
- Verify public endpoints return only intentionally published fields.
- Verify the Cloudflare Pages production deployment and logs.

**Current implementation status (29 December 2026):** Result moderation RPCs and age-group publication/ranking are applied to the dedicated project `barghfaltgyopknnxmsv`. RPC execution is restricted to `service_role`; null/revoked staff identities are denied. The `abacus-admin-workflow` Edge Function is deployed at version 45 with authenticated result actions. The Admin Results panel is committed on `main`; the latest GitHub validation run passed type-check, production build, question-redaction contract and snapshot contract. No scored exam attempts currently exist in the competition, so moderation and ranking have not yet been exercised against real exam results. Cloudflare Pages frontend deployment is manual and remains pending. Certificate PDF generation/issuance, public verification and participant result display are not yet implemented.
