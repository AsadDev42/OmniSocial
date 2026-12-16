# Public trial: X and WhatsApp

Baseline #44: 141 CJK characters displayed as 141 / 280 on Home, despite the Compose counter displaying 282. The trial also offered WhatsApp inside the post selector, even though WhatsApp messaging has a different route and no feed.

Home now uses the same vendored X parser and normalized overflow boundaries as Compose. Exceeding the publishing limit is still allowed for a draft. If the parser fails to load, no substitute count or red overflow is presented. WhatsApp is a separate link with an explicit new-tab label, and no draft or first comment is sent to that page. Keep writing on Home or continue to Compose.

Scope: website preview and local handoff only. Platform permissions, account connections, provider delivery, feature parity, and hosted messaging are not verified by these tests. No new service worker paths; the parser has always been in the install cache. Release cache: r119.

Checks: scripts/qa_home_draft_destinations.py (Chromium 320/390/1440, NFC, URL weighting, emoji, oversized captions, draft preservation, unavailable parser); qa_offline_marketing.py (offline from initial shell install); qa_visitor_planner.py (existing demo and private Threads handoff), qa_approved_identity.py.
