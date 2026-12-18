# Required Team approval: boundary and acceptance checklist

Team input and the final admin decision work locally. They are not a required approval policy. This document records the next implementation boundary; nothing here enables the scheduler or puts existing posts on hold.

## What must change together

| Entry point | Current main path | Required behavior when a workspace opts in |
| --- | --- | --- |
| Team Queue | `backend/src/app.js`: `POST /api/posts/:id/review-decision` | Expose the current reviewer count and revision; only an authorized final reviewer can promote the exact reviewed post once the configured requirement is met. |
| App/API direct save | `backend/src/app.js`: post create, update and bulk operations | Direct writes must not create or promote an unreviewed Ready team post. An edit to a protected Ready post cannot keep authorizing different content. |
| Guest link | `backend/src/app.js`: client decision and conditional Ready promotion | Preserve and show the external client's decision without counting a guest as a Team reviewer or promoting without Team clearance. |
| Public API | `backend/src/public-api-v1.js`: create, schedule, approve and Ready edit | Enforce the same server rule with explicit errors; API scope alone cannot grant approval. |
| MCP | `backend/src/mcp-core.js`: draft create, status change, edit, and publish preparation | Same rule as the app; a trusted workflow or broad tool scope must not substitute for approval. |
| Delivery | `backend/src/scheduler.js`: due scan and final dispatch recheck | Check the approval for the exact content being dispatched. Default-off workspaces remain unchanged. Distinguish a blocked dispatch from a provider failure. |
| Migration and roles | SQLite schema and workspace management | Set the policy off by default. Test how pre-existing Ready posts, expired membership, and actor role changes affect an opt-in. Never silently apply a new rule retroactively to unrelated workspaces. |

## Acceptance

1. Start a disposable owner/admin/editor workspace with no credentials or scheduler. Default-off reads and writes match the current behavior.
2. Enable the policy for one workspace. Two distinct eligible reviewers approve the same saved revision; duplicates and the author never increase the count. A different workspace is unaffected.
3. A rejected change, an edited caption or attachment, or a no-longer-eligible reviewer cannot authorize the current revision. Guest approval remains visible separately.
4. Verify the same outcome through Queue, generic REST, public API, guest link and MCP. Use only simulated delivery to prove no unapproved provider call is attempted.
5. Verify cross-tab races, repeated requests, restarts, and current Ready entries. The policy should expose how to return a changed post to Review and how to handle any posts already Ready when it is enabled.
6. Verify real workspace adoption only after the target backend is deployed separately. Pages does not ship the server or policy.
