# Release preparation

These modules are intentionally outside the staging deployment manifest. No service is connected.
Keep credentials and exports outside Git. Use the approved hosting secret store.

## Mail

After approval of the live runtime and mailbox, use enquiryMailer from the live enquiry handler after a unique record is saved. Pass only its numeric ID. Store the delivery outcome separately from the saved enquiry. Do not use the notification handler for password resets. The adapter requires IC_RUNTIME=live, IC_MAIL_ENABLED=true, IC_SMTP_HOST, IC_SMTP_PORT (465 or 587), IC_SMTP_USER, IC_SMTP_PASSWORD, IC_MAIL_FROM and IC_ENQUIRY_TO. Confirm domain authentication and recipient ownership before a controlled delivery test. SMTP acceptance is not inbox confirmation.

## Measurement

Confirm the chosen property, tag ownership and consent policy. Install the approved Google tag once on the live website with automatic page views disabled. Pass the real browser origin, gtag, measurementId and a function returning current analytics consent to analyticsForwarder. Call the returned function for accepted journey events only. Do not replay pre-consent events. Check DebugView for a single generate_lead after the first successful submission. Disable automatic form tracking to avoid duplication. Never include raw form values or search queries.

## WordPress rehearsal

Use a private local copy of the reviewed WordPress REST export and an isolated migrated indus_stage database on loopback. Run tools/wp_review.py first. Reconcile images, markup, SEO and permalinks with the original. Keep the original archive for rich text, authors and dates. The importer handles plain text only. For a reviewed, unflagged batch, use the following from cms, replacing both paths with private files outside the repository.

    python3 -B - /private/posts.json /private/reviewed.json <<'PY'
    import json, os, sys
    from tools.wp_review import plan
    with open(sys.argv[1], encoding='utf8') as f:
        batch = plan(json.load(f))
    if not batch or any(row['issues'] for row in batch):
        raise SystemExit('Resolve all review flags before export')
    with os.fdopen(os.open(sys.argv[2], os.O_WRONLY|os.O_CREAT|os.O_EXCL, 0o600),'w') as out:
        json.dump(batch,out)
    PY
    node tools/import-articles.mjs /private/reviewed.json
    node tools/import-articles.mjs /private/reviewed.json --apply-drafts

Existing slug/path pairs are skipped even if source text changed. Compare changes separately. Conflicting identifiers halt preflight. Writes are per article. Rerun after interruptions and reconcile totals before a separately approved hosted import. No redirects are activated.
