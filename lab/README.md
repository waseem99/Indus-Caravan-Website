# Tour model experiment

Run npm ci and npm test here with Node 24.24.0. This isolated Payload Local API experiment uses a temporary SQLite database and synthetic fixtures only. Each run discards its records. No server, public API, admin UI, real user accounts or deployment.

The checks cover draft visibility, anonymous creation denial, editor publishing, preservation of published content during edits, short and variable tours, 18 itinerary rows, birding filters and editor deletion denial. These tests do not establish compatibility with any hosting plan.

Before integration, validate the actual publishing workflow, hosting, storage, role design, backups and URL mapping. Keep this experiment separate from site changes.
