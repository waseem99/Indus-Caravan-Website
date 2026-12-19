# Indus Caravan CMS

Payload 3.97 · Next.js 16 · PostgreSQL. This branch adds the CMS under cms/. The earlier SQLite lab is separate. There is no website release or production workflow.

## Running the CMS

Use Node 24.24.0 and npm ci in cms/. Supply DATABASE_URL for a dedicated empty PostgreSQL database and a randomly generated PAYLOAD_SECRET via local environment variables or an untracked .env file. Run npm run payload -- migrate, then npm run build and npm start -- -H 127.0.0.1. Check /health and visit /admin. Keep registration behind access protection. The first registered account becomes administrator. Later accounts default to editor. Password recovery email requires an email provider before external onboarding.

## Editorial workflow

1. An administrator creates individual editor accounts under Users. Editors can read their own profile and work on content. Only administrators manage users or delete content.
2. Add JPEG, PNG or WebP assets up to 2 MiB in Media. Enter alternative text and credit. Staging stores small assets in PostgreSQL. Authenticated image access is required. Plan public delivery for approved assets with the frontend.
3. Create destinations and publish the ones ready for linking. In Tours enter the existing /tour/tourNN/ or /tour/trekNN/ route, title, duration, season, areas and themes. Attach the cover and gallery. Add ordered itinerary rows, inclusions and metadata. Save a draft, review and publish.
4. Homepage provides headline, introduction, hero image and featured tours. Published tour and destination content is readable through /api/tours and /api/destinations within the protected environment. Drafts remain editorial. Keep real client data out of test fixtures.

## Staging and quality

Run each suite on a separate, freshly migrated, disposable local indus_stage database. npm test covers role checks, media persistence, destinations, homepage, tour durations, filters and revision visibility. After building, node --env-file=.env api-test.mjs starts a server on loopback port 3155 for the HTTP suite. Never run fixtures on hosted data.

The GitHub workflow uses separate temporary PostgreSQL service containers. Run the Vercel build with node preview.mjs from cms/ only on the dedicated protected Preview with a staging-only DATABASE_URL and PAYLOAD_SECRET. This command builds before applying pending migrations. Do not point at shared or live data. Keep deployment protection on during first-user setup. Verify health, sign-in, image upload and retrieval, draft visibility, publication and persistence after redeploy. To roll back select the preceding compatible Preview and restore a pre-migration backup if required. No production alias, public domain or email change is included.

## Isolated Preview database

The initial staging migration uses only the indus_cms_preview PostgreSQL schema. The unshipped default-schema migration has been superseded. Existing disposable local records in the default schema will not be imported. Use only the designated staging database. The Vercel deployment target must be explicitly set to staging, with the preview runtime and project guard enforced. Omission of the target can select production for a new project.

## English tour import (one-time, protected staging only)

From cms/ with Python 3, lxml and curl, run the following in a trusted working copy. Keep the snapshot, generated bundle and asset files outside Git. The public route list and manually curated destination links are in tools/. Review them before a new snapshot, especially if the site changes.

```sh
umask 077
work=$(mktemp -d)
python tools/snapshot.py "$work/site"
python tools/catalog.py "$work/site" tools/filters.json source.b64
```

Review the bundle before use. This extracts the English listing, itinerary groups, tour covers and slider images, summaries, available metadata and homepage recommendations. It excludes departure and cancellation terms. The staging draft uses the tour17 header year 2027 for the departure. Recheck availability before publishing. Destinations are linked labels, not researched guide pages.

Use only the already migrated, dedicated Preview with protection enabled, no active editors, a backup and no published tours. Supply source.b64 privately to a single staging build, outside public/. The one-time build command is `node tools/import.mjs && node preview.mjs && node tools/verify.mjs`. Routine builds use `node preview.mjs` without the bundle. Never add the import to the normal build or CI. Local rehearsals can set MOCK_IMAGES=1 on a disposable loopback database. Never use mocked media on staging.

The importer resumes by original media URL, destination name and tour route. It skips existing records, fills only an empty homepage and checks source parity. A mismatch requires review, never a blanket reset. Images use atomic metadata and byte writes tied to the current schema. The verifier is for the initial snapshot only. It starts the built app on loopback, tests an editor session, checks content and images, briefly publishes a synthetic tour inside Preview and cleans up the temporary record and accounts. Check cleanup if the build is interrupted. Confirm the protected deployment URL separately after rollout.
