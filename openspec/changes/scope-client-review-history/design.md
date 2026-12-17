Use the existing Queue link list and native details/summary. Show counts without fetching message bodies. Open one link at a time, with loading, empty, retry, and unavailable states. Only a response carrying the exact link, post and scope can fill the disclosure. Clear bodies on close, navigation, refresh, or sign-in change. Seen counts are per server/account; no note body or token goes to browser storage.

One server-side rule gates list, detail, revoke and the caller's existing share export. Current Team owners and admins see links in their authorized workspaces, editors see the links they issued while they are authorized, and viewers and former members cannot see Team history. Personal history stays with its original owner. Personal export retains only authorized links that caller minted, never all manager-visible records.

An additive SQLite migration stores the original link scope independently of the mutable post. If a post moves, the source workspace retains its feedback but cannot see the destination's newer caption, account or schedule; the destination cannot inherit the old feedback. The server reconstructs a pre-migration scope only when the existing snapshot hash still proves it. Legacy unversioned links and stale older links without scope proof stop serving new views or feedback, remain stored for retention, and do not block a replacement. The Queue only opens history if the list API confirms its scope version. Deployment needs the backend migration and restart before enabling hosted history.

## Inline notes readback

Add an inline-note count to existing authorized metadata, and a bounded inline array to the on-demand detail. Check the already-authorized link ID and matching historical post first. No additional unauthenticated read, token, schema, or write. Older servers that omit the fields continue to show standard responses. The Queue counts each note once and marks it seen only after opening its exact history.

## Keyboard recovery

Keep the native summary as the focus anchor while replacing a focused retry button. If an authoritative 403 or 404 removes a focused card's actions and history, move focus to its unavailable message in the same card. Do not move focus when the operator has left that card. Keep the authorization and request-version guards, scope, and seen counts as before.
