# Preserve the Accounts view when returning from Connections

A creator searches for an exact handle, selects a category and connection state, opens its details and wants to get back to that same directory. The visible Back button should not pile up copies of the screens they just left.

1. Compare visible Back with native Back on the exact filtered account pair after detail reload. Include an earlier unsaved draft to prove how many history entries go back.
2. Reuse the application-owned Accounts predecessor only for same-scope, exact navigation. Preserve the existing filter restore and Accounts heading focus, without adding a new stored preference or URL query.
3. With a direct link, a sibling jump, or changed identity, safely return to the active directory. Never use history to leave the application or copy another scope's search.
4. Test local and authorized fictional workspace cases, direct routes and overlapping handles, and run the existing Connections scopes and retry cases before release.
