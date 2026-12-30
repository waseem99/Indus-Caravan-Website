# Islamabad editor practice | Private preview

Use named accounts. Keep real enquiries, visitor data and private photos out of practice.
The root opens the admin area. **/explore?sample=1** is a separate demonstration.
Its six illustrative journeys do not come from the database. Its form cannot create a lead.

## Prepare a tour

1. In Tours, open the existing record by its original route. Do not change the route to rename a tour. Check duration, season, region and interest against the approved source. Leave unknown classifications for review.
2. In Media, select an approved image or upload a credited JPEG, PNG or WebP under 2 MiB. Describe what is visible in the alt field. Set a cover, then add gallery images in viewing order. Do not delete shared files.
3. Enter a short summary, then one itinerary row per day or consecutive group of days. Keep the sequence and inclusions consistent with the source. Provide a unique search title and description. Save a draft. Check the version history before replacing earlier edits.
4. Have the designated reviewer check dates, image rights and wording. Do not publish client material during practice. Use an approved published test fixture on an isolated local database for the following exercise.

## Check the visitor experience

Open **/explore**. Only published records appear. Search by title or season, combine a region and interest, then clear filters. Check a trip on a phone and a laptop. Verify the itinerary order, cover and additional images. Report any mismatch using the route and device, without personal details.

## Process a test enquiry

Use fictional details and guest@example.invalid. A successful test creates one CMS entry, with simulated delivery only. Check Enquiries for its route, campaign and group size. A timeout is not confirmation. Retry on the same form to retain its request key. If delivery failed, ask the administrator to investigate rather than submitting a fresh copy.

Assign responsibility, record a short internal note and set the status to match actual progress. Use New for unreviewed, Contacted after a reply, Qualified after confirming fit, Converted for confirmed business, or Closed when no action remains. A WhatsApp tap is not an enquiry or a conversion. Only administrators export CSVs or manage accounts.

## Developer checks

Run `node --test explore.test.mjs` in cms. Use the disposable HTTP suite in README for database integration. Never run fixtures against hosted staging. Inspect window.previewEvents in a test browser. Only event names and tour paths appear. No tag vendor is connected. Expect generate_lead only for a new accepted CMS submission and sample_enquiry only for the sample form. Check refusal, consent and withdrawal before enabling any tracking vendor in future.

Keep noindex and the existing staging guards. Existing sitemap and robots routes stay unchanged. Public routing, accessible image captions on final templates, final designs, email delivery, analytics activation and cutover require separate review.

## Editorial homepage on protected staging

1. Sign in at /admin with an editor or administrator account. In the same browser, open /journeys?draft=1. The editor preview can include unapproved content. Never distribute a signed-in session.
2. Use Homepage to set the opening headline, introduction, hero and ordered featured tours. Pair the hero with the first featured tour. Add a cover to each tour. The first three journeys with covers supply the carousel.
3. Use Website for the overview, credentials, FAQs and approved testimonials. The Homepage and Website globals remain restricted to signed-in staff. Without a CMS session, /journeys shows only published tour information and linked tour imagery.
4. Check region, interest, season and duration in Tours. Filters use the actual CMS labels. Open the itinerary, check inclusions and photos, then return to confirm the filters. Saved journeys last until reload.
5. The draft view disables submission. In /journeys, submit only synthetic test data using an @example.invalid address. Check Enquiries for the selected route, visitor type and simulated delivery. No external email is sent.
6. Review the published-only list in /journeys. An empty list is expected before approvals. Keep imported tours in draft until authorised. The root address continues to open the admin interface.

## Tour links and quality checks

- Keep the original route in Payload, including its final slash. A published route such as /tour/trek05/ resolves to its direct trip page. The sitemap uses the final address without a trailing slash. Drafts stay outside the sitemap and return 404 at their direct address.
- Search by destination or use the links in the itinerary. The published catalogue uses published destination names when available, otherwise the original route map. Editors can preview draft names separately.
- Review /service/report while signed in. Check incomplete days, duplicate search descriptions, missing destinations and conflicting canonical URLs against approved material before editing.
- A retired numbered tour URL may redirect to a published tour via Redirects. Verify with a temporary 302 before choosing 301. Active and draft routes take priority. No redirects were created on staging for this release.
- Test with fictional data. Open Enquiries, review the journey and campaign, assign an owner and update the status. No live mail is sent.

## UAT and conversion checks

Use synthetic details only. With a published tour selected, open its itinerary, bookmark it, then start an enquiry. The local previewEvents array shows page_view, view_item_list, filter_journeys, view_item, add_to_wishlist, remove_from_wishlist, select_enquiry, form_start and generate_lead as applicable. It resets at page load and holds at most 150 events. Drafts never report events. Only the event name and a controlled page path are recorded. No tracking vendor is connected.

A successful new submission records generate_lead once. Do not include clicks, validation failures, duplicates or unavailable responses in conversions. Check that the simulated delivery and campaign fields appear in the editor's Enquiries list. Test staff-only /service/report after edits. Flags identify items to review, not authorised changes or confirmed departure dates.

## Blog onboarding exercise

Use a disposable database and fictional material. The existing WordPress link stays in place.
The Journal is a separate preview, not a migration of the live blog.

1. Sign in as an author. Under Blog → Articles, add a title, unique lowercase slug, byline, category, tags, short summary and plain-text paragraphs. Save Draft, then open Preview in the signed-in browser. The author role is for a shared writing desk. Authors can see each other's articles and edit unpublished drafts.
2. As an editor, review the copy, add a credited cover with alt text, select destinations and related tours, and check search title and description. Only released journeys and destinations appear on the story.
3. With a test article, choose a future Visible From time, verify the timezone and publish in the isolated database. The journal checks this time at each request. This is not a background job. Confirm the article is absent at /journal and the signed-in draft preview still works.
4. Clear Visible From and publish the fixture again. Check /journal on mobile and desktop, open the article and follow its tour link. Save a draft revision and compare with the released copy. Review version history before restoring.
5. Use the enquiries role for lead follow-up without article access. Existing editors retain enquiry access. Preview notifications stay simulated. A connection refusal or temporary DNS failure gets one retry. Check other failures manually before resubmitting.
