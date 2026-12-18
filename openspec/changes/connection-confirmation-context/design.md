## Approach
Reuse the existing dialogs and response fields. Hold a session, role, workspace and navigation snapshot over asynchronous prompts; stop if context changes before verification. Compare normalized account identities, but require an exact server connection ID, workspace, platform, provider, and connected status. Refresh the current list on an unconfirmed result without reporting success.

## Verification
Browser fixtures cover navigation during confirmation, wrong or pending receipts, and an exact receipt on mobile and desktop. The fixtures never contact a provider.
