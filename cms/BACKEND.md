# Indus Caravan backend operations

The deployment is a protected Preview. No live domain, mail, WordPress or analytics integration is enabled. The runtime rejects production Vercel environments. Do not remove the guards to launch. The old static-site scope and the subsequent CMS decision require an agreed release architecture with Japan.

## Editorial controls

- A trusted owner should use the protected first-registration page before wider access. Create named accounts under Users. Admins handle users, redirects, deletion, audit review and CSV export. Editors maintain drafts, publish content and update enquiries. Only assign editor access to staff who may view customer information. The test accounts are temporary.
- Website holds the company profile, team, offices, links, reusable sections, banners, FAQs, testimonials, filter labels and page metadata. Review the company credentials and staff roles with the client. The blog path points to the existing WordPress site. Editing blog content remains in WordPress.
- Homepage holds the introduction, hero and ordered tour recommendations. This global is staff-only and versioned. Website, Tours and Destinations support drafts. Keep imported records unpublished until approved. Use version history to restore older content. To withdraw published tours, unpublish them. Deletion is restricted to administrators.
- Respect the source route and itinerary grouping. The tour17 draft uses the upcoming 11–18 May 2027 header date in both fields. Confirm availability with the operator before publication. Do not assume missing themes, difficulty or category tags. Check image usage rights, cover choices and accessibility text. Destination descriptions are editorial drafts from source summaries and itinerary details. Photos are associated from source captions. Confirm empty covers manually.
- Enquiries allow status, owner and internal notes. Do not put customer details in logs, URLs or analytics. Use synthetic test addresses in Preview. The transport generates MIME in memory and discards it, including password resets. It cannot deliver externally. A lost permanent admin password requires operator assistance until an approved mail provider is connected. Review failed or pending notifications before manually following up. Only connection refusal and temporary DNS resolution failures retry once in the preview transport.
- A production privacy policy, deletion schedule, account recovery procedure, email sender and recipient are pending approval. Do not collect real traveller data in Preview. Admin deletion removes the active enquiry. Backup retention and external copies must also be covered by the final policy.

## HTTP contract

Vercel protection applies before Payload permissions. Staff requests use the normal Payload session. Anonymous below means no Payload login inside the protected environment.

| Method and path | Behaviour |
|---|---|
| GET /health | Database readiness, 200 or 503 |
| GET /service/catalogue?page=1&areas=northern&themes=trekking | Published cards, 12 per page, exact filter keys |
| GET /service/trip?route=/tour/trek05/ | Published tour and TouristTrip JSON-LD, 404 on drafts |
| GET /service/photo?route=/tour/trek05/&id=123&width=480 | WebP for a linked published tour asset only, widths 240, 480, 960 or 1440 |
| GET /api/tours and /api/destinations | Payload REST, published content only for guests |
| GET /api/globals/website?draft=true and /api/globals/homepage | Staff controls |
| POST /service/enquiries | Same-origin JSON, validation and simulated notification |
| GET /api/enquiries | Staff list and filters. PATCH /api/enquiries/{id} for follow-up |
| GET /service/enquiries.csv | Administrator only. Logged in Activity |
| GET /service/report | Staff quality report with missing metadata, filters, review flags and photo counts |
| GET /service/redirect?path=/old/ | Returns configured destination and status for a future router. No automatic production redirects |
| GET /sitemap.xml and /robots.txt | Published indexable tour URLs only. Preview blocks indexing globally |

Use a random requestKey (24–64 letters, digits or hyphens) per enquiry. Reuse it across retries for the same email. Supply name, email, country, visitor (traveller or agent), dates (text or Flexible), groupSize (integer 1–500), message (1–3000 characters), optional published tour route, referrer path and campaign object with utm_source, utm_medium, utm_campaign, utm_term and utm_content. Keep the website honeypot empty. The body limit is 16 KiB. The submission limit is ten valid attempts per ten minutes per hashed source, with a shared fallback when the trusted forwarding header is unavailable.

Only the initial 201 includes generate_lead and a page path. Duplicate success returns 200 without an event. Never fire on a retry, error or WhatsApp click. The separate whatsapp_click event represents intent. No analytics calls run in Preview. 422 means validation error, 429 means retry later, 503 means verify delivery or storage before confirming. Never send form fields to analytics.

## Build and recovery

1. Run npm ci on Node 24. Use a disposable loopback PostgreSQL indus_stage database, DATABASE_URL and a random PAYLOAD_SECRET. Do not reuse staging credentials. Run npm run payload -- migrate. Run model and HTTP suites on separate fresh databases as in the CI workflow. The expanded tools/verify.mjs suite assumes the initial 50-tour draft snapshot and prevents publication of imported records by using a separate synthetic tour. It is for supervised acceptance checks, not recurring builds. Run during an editor-free window. Check for leftover synthetic accounts, enquiries, redirects or tours after any interruption.
2. For one-time company enrichment, save the public English about page privately. Run python tools/company.py /private/about company.b64 /private/reviewed-overviews.json with source.b64 available. The optional third input maps destination names to reviewed copy. Supply only the resulting company.b64 to the private import build and run node tools/enrich.mjs after migrating. Never commit generated bundles. Do not rerun after editors start work.
3. Routine staging builds use node tools/release.mjs. Explicit target staging, dedicated project and Preview environment are mandatory. The script snapshots before migration and checks storage if linked. Add --qa only during supervised acceptance. Keep Vercel protection enabled. GitHub CI runs on feature branch pushes and PRs. Push deployment is opt-in. Configure the restricted indus-preview environment on the trusted feature branch, IC_PREVIEW_TOKEN as an environment secret and IC_ENABLE_PREVIEW=true as a repository variable only after approving access. Never use a production token. The automatic job is skipped without configuration. No main branch promotion exists.
4. Backup uses a repeatable PostgreSQL snapshot, gzip, AES-GCM and a key derived from PAYLOAD_SECRET. Keep the matching key in the team vault before rotation. The last three database archives are retained in indus_cms_preview_backups.archives. Verification reloads every populated table into temporary tables and compares row multisets. The archive covers row data including media bytes, not database roles, sequences, DNS or external services. It is not a full disaster-recovery guarantee.
5. The optional private Blob mirror requires the designated Preview store connection. The probe verifies write, read and delete. Each media object is hash-addressed and read back before the database pointer changes. Database bytes remain as a recovery copy. Recoverable database snapshots are also copied to the private store when linked. Independently manage object retention and garbage collection after checking all references and backup dates. No destructive bulk cleanup runs automatically.
6. If a build fails, keep the last healthy protected Preview. A failed build can still have committed migrations. Use a compatible build, inspect schema versions and avoid destructive down migrations. For a full recovery provision an empty isolated database at the matching migration revision, restore approved backup data, reconcile sequence positions, recheck counts, permissions, image hashes, logins and a synthetic enquiry before switching traffic. Retain the original database until acceptance. A full separate-host recovery drill is still required.
7. Monitor /health, IC_SERVICE, IC_MEDIA and build failures, plus delivery status in Enquiries. The protected maintenance check relies on the connected Vercel account. Keep deployment protection enabled. GitHub Actions separately checks code changes.

## Release dependencies

Confirm Sakura plan and Node/PostgreSQL support or approved alternate runtime, routing coexistence with PHP and /blog/, media ownership, backup policy, mail provider, privacy terms, analytics access, priority pages and ten tour URLs. Verify authenticated sender delivery, live data handling, external monitoring, redirects, analytics and cross-site paths in an approved isolated environment. Require release approval and a tested restore plan before any production action.

## Recovery drill and evidence

Use `node --env-file=.env tools/recover-local.mjs` on a disposable loopback cluster only, after running the backup script. The role needs CREATEDB. The drill reads the latest encrypted local snapshot or an explicitly supplied private .enc file and uses the matching secret. It creates a separate random database, applies matching migrations, orders inserts by foreign keys, compares rows, advances sequences and removes only its own successful drill database. A failed drill leaves its isolated database for diagnosis. Never upload a client snapshot to CI. CI uses its own generated fixtures. A local recovery test is distinct from a live hosting restore.

The private media store uses Preview-only credentials. Uploaded content is keyed by SHA-256, so multiple editorial records can share one object. Do not delete a shared file when removing a tour. The verifier removes only its own synthetic uploads and accounts. A staged migration retains the PostgreSQL recovery copy and excludes all private data from Git. Release snapshots and rotating daily archives are separate.

## Editorial acceptance list

After preparing the private catalogue, run `python tools/verify-source.py` in cms/. The original import contained 30 missing source descriptions, six routes without region tags and nine without theme tags. 27 photo references use the tour title for alt text. These counts are review items, not instructions to infer unsupported claims. Prioritize the ten URLs approved by the client. Keep the three alternative itinerary groups on tour25 separate. The destination overview and team migration is draft-only. Validate galleries, personal biographies, dates, prices and permission to display each photo. Blank optional fields require approval or source material.


## Daily archive and health check

The staging-only GET /health/maintenance checks the database, missing media pointers and a sample private object hash. It accepts no parameters. Once per Karachi calendar day when due, it queues an encrypted snapshot with Next.js after(). A PostgreSQL advisory lock prevents competing writers. A shared lock also protects pre-release backups. The daily archive overwrites only its own weekday slot under daily/ on the private preview store. The seven slots are separate from the release archive prefix. A slot is recorded as verified only after readback, decryption and transaction-local restoration checks. The normal /health endpoint is read-only.

The scheduled check must call both endpoints via the Vercel connection. It is an external polling dependency. If disabled or disconnected, the next authorized maintenance check catches up for that day. No production domain, deployment token, customer content or credentials belong in monitor output. Check the private dashboard for IC_DAILY, IC_MAINTENANCE and IC_MEDIA errors. A due result can persist briefly while an archive is running. A timestamp older than 26 hours warrants review. An hourly check is not a guaranteed real-time alert.

## Editorial corrections

The optional one-time tools/editorial.mjs input is a private, gzip-compressed base64 JSON bundle named editorial.b64. Keys are covers (destination to original URL), alts (URL to previous and reviewed caption), and seo (route to description). Use only on the original staging import with no active editors. Do not rerun automatically. It fills blanks on drafts, applies reviewed captions only when the previous tour title still matches, and verifies that core tour details and publication states did not change. The six area assignments and nine theme assignments are editorial suggestions, not original filter memberships. Original filter sets remain available in tools/filters.json. Confirm them before publishing. The Karachi cover is from the company blog, used as a staging draft asset only. Confirm reuse rights before launch.

## Journal pilot and migration preparation

The new Articles collection runs alongside WordPress. Keep the existing blog URL and WordPress editorial process until a cutover is approved. The journal uses plain text. Media, rich formatting, internal links, original dates and final redirect mapping require review before import. Raw article endpoints require editorial access. The protected /journal page uses publication status and an optional time gate. Do not enable live delivery or indexing for this exercise.

Run the existing migrations and tests on separate fresh local databases as described in README. Also run the following from cms.

    node --test explore.test.mjs notify.test.mjs
    python3 -B tools/test_wp_review.py
    python3 -B tools/wp_review.py /private/path/posts.json

Use one combined JSON array from WordPress REST posts with _embed. Keep exports outside the repository. The dry run checks duplicate IDs, paths and slugs across the input, identifies missing fields, maps terms and Yoast fields, and prints counts only. It does not fetch files, write CMS records or check existing database collisions. Review flagged records before any import.

The journal migration creates new tables and roles. Take and verify a backup on the original revision before migrating. The recovery drill expects matching migration versions. Rollback drops article data and requires prior review and reassignment of author and enquiries accounts. Never automatically promote them to editor.
