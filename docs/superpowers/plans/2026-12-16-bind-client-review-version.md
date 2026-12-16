# Bind client feedback to the reviewed post

**Goal:** A client's approval or change request cannot be mistaken for feedback on a later revision.

**Plan:** Use real loopback Team roles, Editor Submit for review, Admin Share with client, signed-out client approval and internal Admin approval. Reproduce the old link showing edited content next to previous approval. Lock new feedback-only links to exact deliverable content; cover both read and submit. Admin keeps old responses clearly labeled and can create, revoke and expire a replacement. Clients without a valid current link see no caption or responses. No client login, delivery, new permission, design changes or public-site edit.

**Acceptance:** Chromium with distinct local Editor, Admin and anonymous client, SQLite status and feedback evidence, narrow and desktop layouts, deliberate stale form handling, no provider traffic. Backend matrix includes same status-only, opted carousel change, workspace move, expiry, revocation and legacy links.

## Verification

The current main reproduction showed the edited caption through the old client link after a real Team editor submitted it, the client left feedback, and the admin approved then revised it. The same workspace with the fix keeps status-only updates reviewable, rejects old-version GET and submit requests, retains earlier feedback for the admin, and supports a fresh link to the updated version. Client feedback is not a publishing approval. Admin actions now wrap inside their review cards at phone widths.

Run `CHROMIUM_PATH=/path/to/chromium python scripts/qa_team_client_review_version.py` with backend packages installed, and `node --test backend/test/client-review-version.test.js backend/test/carousel-references.test.js`. This uses real loopback Express/SQLite and fictional roles; a synthetic eligible channel opens app navigation without contacting a provider. No email, provider calls, hosted deployment or real client data. The browser suite separately counts one known anonymous sandbox-only diagnostic and fails on application source errors.
