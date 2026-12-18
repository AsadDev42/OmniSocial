## Why
Advisory Team input is not two-person approval. Workspaces that require peer review must enforce the rule before final release.

## What Changes
An owner can opt a workspace into two distinct, active, non-author approvals of the exact saved review. Guest decisions remain feedback. Only a workspace owner or admin can release to Ready after the two decisions. Existing workspaces remain standard until enabled.

## Capabilities
### New Capabilities
- `require-two-workspace-reviewers`: Exact mandatory peer approval.

## Impact
Team and Queue controls, optional backend schema v42, safe status transitions and scheduler. No social posts, email, or live backend deployment.
