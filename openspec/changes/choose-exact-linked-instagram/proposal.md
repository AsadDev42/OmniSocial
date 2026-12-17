## Why

Instagram's Facebook Login flow could persist a Facebook User token with no verified Instagram account. It also showed a generic paste-IDs form instead of a user-owned chooser. Use Meta's Page-token flow with a separately scoped workspace and professional account.

## What Changes

- Keep current app design, signed-out planner, Facebook Page and Instagram Login flows. A manager explicitly starts Instagram (Facebook Business), optionally asks for conversation-read grants, then returns to choose verified candidate accounts by Page and professional ID.
- Show only display metadata during selection. Verify selected Page/professional pairs with their own Page token before storing. Preserve exact reconnect identity. Fail closed on role, account mismatch, stale session, and provider refusal.
- Keep client-link access limited to the original live link and authorized account selection. Do not add static claims, connected inbox reading for this mode, message sending, or scheduler changes.
