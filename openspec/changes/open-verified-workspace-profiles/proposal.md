## Why
A provider-confirmed account that exists only in the workspace has Connection details but no direct way to open its native profile for bio/cover editing.

## What Changes
Add an exact native profile link to verified workspace-only rows with deterministic Instagram, TikTok, X or Threads handles. Retain the local account and Connections flows, and label native profile editing as external.

## Capabilities
### New Capabilities
- `workspace-profile-handoff`: Exact native links for supported workspace-only accounts.

## Impact
Accounts route only, shadcn/ui unchanged. No automatic navigation, API writes, provider permissions, new external integrations, or inferred links for IDs and unsupported formats.
