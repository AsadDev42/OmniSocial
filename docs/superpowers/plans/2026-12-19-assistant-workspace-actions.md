## Flow
In AI Assistant, ask for a caption; then say “Save last reply as a draft” or select “Save as Team draft” next to that reply. The review shows the exact selected text and Team name and requires a platform. Confirm Save to Queue; success means an ID and matching workspace, text, platform and Draft status came back. Open Queue to the Team Draft filter and focus the exact visible row if available. Cancel, previous Compose drafts and normal publication remain independent.

## Safety
Execute only user-triggered app actions, not model instructions. Use the existing role-gated POST /api/posts endpoint without query parameters and with a stable key for that reply/platform. Submit only exact text, platform, workspace and Draft status; no account, date, time, role, or other model-controlled fields. Verify setup and scope before the request and after each await. Retry safely without duplicating. Do not expose Personal server drafts via Team scope.

## Next actions
Explicitly separate reads (analytics, queue summaries), changes with preview (schedule planning, reviews), and outbound actions (publish/reply/invite; exact confirmation and provider evidence required). Each gets its own scope, permission gate, and acceptance test. Do not claim these ship with this change.
