# Team carousel replacement and review

Baseline 49d09d9: real Editor Compose uploads and submits, manager opens exact carousel in Queue, replaces one image with a different PNG of the same name, size and position. A second Team tab and old guest approval correctly get 409. At both 390px and 1440px, the reviewer who just saved the exact replacement also gets a stale 409 on their next explicit Request changes: the modal has the new version but the Queue does not.

Use an old→committed review receipt inside the existing write transaction, visible only to owner/admin while In review. The initiating card adopts it only if its previous version, post, workspace and session match. Do not replace cards with an unseen later version. Keep the stale guest flow, draft and Queue rules, original bytes, frozen brand and all provider/delivery states unchanged. Test in a synthetic loopback workspace; never enable sending.

## Verified scope

Local real HTTP browser fixtures passed 390 and 1440px. The stale independent Team review fails with `review_refresh_required`, the guest retains its unsent note after `review_changed`, and the initiating manager can request changes exactly once against the committed attachment. A 1440px case where a separate Editor changed the caption during the open media dialog refused to adopt the receipt and made the manager review the current card. The replacement original downloads byte-for-byte, no approver or publish attempt is created, and no actual provider or guest was contacted. Targeted backend regression suite passed 21/21. Connected publishing and broader format/large media coverage are separate gates.
