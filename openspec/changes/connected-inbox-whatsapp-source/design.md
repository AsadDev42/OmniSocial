## Context
The WhatsApp reader already scopes server reads and writes, appearances, drafts, polling and errors. Reuse one DOM instance.
## Goals / Non-Goals
Provide same-route messaging and actionable setup. Do not merge provider payloads, broaden privileges, change brand components, bypass Meta approval, or auto-enable automation.
## Decisions
Reuse the reader in an Inbox source and return it home when closed. Use active workspace only in shared Inbox; local practice remains in the dedicated workspace. Preserve Comments as its own sidebar destination.
## Risks / Trade-offs
Closing, navigation and invalidated scope must stop polling and discard visible stale responses. The manual source remains separate inside the Inbox. Avoid labeling a provider connection as verified until the provider and workspace confirm it.
