## Why
Queue loaded every share link's comments before the operator chose one, presented those comments without chronology, and marked them read without opening them. Former issuers could still reach Team history. When a post moved to another workspace, its old feedback inherited the post's new workspace instead of staying where it was recorded.

## What changes
- Give each existing Queue link one Review history disclosure. Dates and decisions load only for the opened link and stay attached to the original review.
- Pin each newly created link to the workspace or Personal account where it was shared. Restrict internal list, history, revoke, and the issuer's share-data export to the appropriate active role in that scope.
- Adopt older versioned links only if their existing snapshot proves the original scope. Leave ambiguous records and their comments in storage but stop serving them; issue a new link from the Queue to resume review.
- No new API routes, changes to post contents, changes to expiry rules, provider activity, or outbound notifications.
