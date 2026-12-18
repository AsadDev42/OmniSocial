# A–Z acceptance recheck on main r299

The [acceptance matrix](CHUNK-ACCEPTANCE-2026-12-18.md) is the completion ledger. This recheck records only tests actually run on baseline `3b4111617c10f9c6353c3892d570b1ed103b35df`, and a separate packaging fix where noted. It does not close the 19 build rows or either final release gate. Mobile and desktop refer to Chromium viewport fixtures, not physical devices. All accounts, workspaces and messages were fictional. No provider connection, external send, payment or hosted deployment was performed.

| Chunk | Fresh evidence | What remains unproven |
|---:|---|---|
| 12 | Live Pages files matched the exact r299 app and service worker; Docker hosted packaging audited separately. | Actual container build on target infrastructure, HTTPS staging, private persistent volume and authorized recovery. |
| 13 | New visitor opens the public CTA, enters Personal, adds an exact account, queues a first draft and finds it after reload (390/1440). | Hosted creator/editor/admin/guest end-to-end and the full canonical action inventory. |
| 14 | Accounts → exact detail → Back/reload/focus, plus connection lifecycle suites and unavailable routes. | Real OAuth, permission and reconnect against an authorized account. |
| 15 | Browser Restore names categories and rejects a concurrently changed category without overwriting unrelated data (390/1440). | Hosted backup and workspace permission/recovery drills. |
| 16 | Three viewports test changing the companion address while a request is pending; the old response cannot attach to the new address. | Verified HTTPS companion and exact number in authorized staging. |
| 17 | Fixture history keeps the selected conversation, deduplicates messages and preserves the draft in three viewports. | Real inbound delivery, read status and the selected conversation on a verified number. |
| 18 | Fixture reply result distinguishes failed, forbidden, mismatched, simulated and accepted; scoped draft and retry identity preserved. | One permitted real reply and its exact provider receipt. |
| 19 | Three viewport fixtures test local WhatsApp rule preview, human takeover and no send. | Hosted opt-in, pause, takeover, STOP and duplicate protection with live provider events. |
| 20 | Instagram/Facebook reader cases verify exact account/thread, history and lost access in three viewports. | Approved permissions and real inbound and reply receipt. |
| 21 | Public YouTube comments read path passes signed browser → loopback backend → two fixture operations at 390/1440; three browser-only configurations cover races and errors. | Actual authorized platforms, moderation and supported replies. |
| 22 | Exact account analytics and export on signed loopback routes, including late and failed range responses (320/390/1440 across suites). | Live metric provenance and scoped production permissions. |
| 23 | Three competitor-evidence browser configurations cover edit, retry, compare, reload, CSV and JSON restore. | Dated live competitor discovery, metric comparability and ads reporting. |
| 24 | Personal carousel saves and reloads across destinations; Queue original bytes and order remain exact without posting. | Every native format and provider transport, including large connected video. |
| 25 | Publishing handoff distinguishes local versus synced modes; exact YouTube title/description and delivery status, plus Calendar slot/undo regressions. | Actual worker launch, delivery and reconciliation on an approved staging account. |
| 26 | Fresh Owner → Editor → Admin browser journey: invite, accept and reload, Team draft, Personal conflict, review and exact Ready (320/390/1440). | Real email, hosted acceptance, guest scope in production and multi-reviewer parity. |
| 27 | Private Support request reload, reply, recovery and operator handoff checked in isolated fixtures. | Hosted notifications/operator setup and incomplete integrations. |
| 28 | Route, keyboard focus, Back/Forward and responsive checks on the app shell; no change to canonical URLs. | Owner acceptance across independent physical-device sessions. |
| 29 | Keyboard suite passes 320/390/720/1440 with a fixture-only manual Analytics observation; 720 is a reflow proxy, not native zoom. No assertion, design token or logo changed. | Complete all tab empty/error states on real devices and assistive technology. |
| 30 | Four-width website launch guides, visual assets, links, theme switching and sitemap fixture. | Full real-device performance and owner review, and real proof for connected capabilities. |

A separate exact-release API subset passed **47/47** tests: scheduler mode, buyer readiness, prepared publish version, WhatsApp preflight/inbox/rules/notes, YouTube comments, analytics, carousel delivery and Team/client review. These are local contracts, not external delivery receipts.
