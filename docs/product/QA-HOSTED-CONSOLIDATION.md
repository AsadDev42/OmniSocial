# Consolidating verified hosted work into one source tree

The new candidate is based on main \`cf347d99431398905989c6d0f30cf5a24055e034\` (PR #34). Historical draft #11 at \`c8a75ab05bab55084b959cae31438a6b20b3ca69\` is evidence/source only. It was not changed or used as the release base.

## What came forward

- Private Team carousel PNG/JPEG originals in Node/Express/SQLite, ordered playback/download, scoped per-draft slide backup and restore, role checks, revision checks, quotas, protected client-share disclosure, and the exact Compose → saved Draft → Queue media handoff. This does not enable automatic Carousel delivery.
- Personal draft media restoration when returning from editing another post; account-record restore, cancellation, a single Settings download, and no cross-account upload by accident.
- Closed-registration and redeemed-in-another-tab invite recovery, alongside the latest optional Team step and return to the original task.
- Workspace-bound WhatsApp thread assignment under the configured, existing Inbox connection. Browser-only mode still records no live delivery. Existing reply-window gates stay.
- Current main’s Analytics report, all newer navigation, public site and approved logo, and Calendar controls remain. The comparison scroll hint and authenticated report proof came forward; the already-live Analytics redesign did not get applied twice. Calendar’s existing weekday destinations and CSV draft guards are retained.

## Evidence and boundaries

- The full Node 24 backend suite executes 500 tests with real loopback HTTP and sandboxed fixtures. The independent production-entry-point smoke validates same-disk restart, separate SQLite restore, Viewer scope and original bytes in order. It does not test a deployed backend.
- Chromium checked Team Carousel sharing/preview/upload/reload/restore across Owner and Viewer sessions, exact account report data at 320/390/1440px in both themes, browser CSV handoff, destination-specific captions, first-run account isolation, weekday scheduling, optional Team setup, invite recovery, Personal backup and sync ownership. Real loopback HTTP WhatsApp Inbox and customer-window checks use synthetic state and no provider.
- Approved assets and manifest destination checks pass; no changes to brand files, marketing assets, deployment workflows, environment settings, scheduler or Calendar layout. GitHub Pages serves static content only. The hosted media controls require a signed-in workspace; live WhatsApp still requires separate configuration.
- An external service with durable storage, real provider credentials or delivery, big videos, a full whole-workspace disaster recovery run, and complete product parity are not certified. No external accounts, messages, provider calls, production data, secret files, deployment or payment are in scope.
