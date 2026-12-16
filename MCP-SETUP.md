# OmniSocial MCP setup

The public browser planner stores its data in that browser. Its data is not exposed to an MCP client. The optional [backend](BACKEND.md) has a separate local stdio server in `backend/mcp-server.js`, operating on the configured SQLite database as the configured OmniSocial user. Do not share the service with an untrusted client or use another user's database or identity.

1. Install the backend dependencies and register your own user in the backend first. Set the correct database path and a dedicated `OMNI_USER_ID` in private local configuration. Check the identity instead of relying on the process's default numeric ID.
2. Point a trusted stdio-compatible MCP client at the local Node script. Launch it with the same database configuration as the backend. Never check keys, tokens, or a private SQLite file into Git or expose them in a prompt or screenshot.
3. Start by listing workspaces and drafts. `list_posts`, `list_workspaces`, and `publish_queue` read existing records. `create_post` writes a record. Check the exact record, workspace, account and intended status before approving a write. Use a trusted client that asks before writes; the stdio server does not present confirmation dialogs.

## Save a draft without sending

Use `create_post` with `platform` and `text`. Leave `status` unset or choose `draft` so it stays unscheduled, and leave `workspace_id` unset to save a Personal draft. `update_post_status` changes the saved status without editing the caption; `review` does not notify anyone. Do not mark a post Ready unless you intend it to be eligible for scheduling. Mark it Posted only after verifying that it was published.

Post responses contain previews, not necessarily the full caption or first comment. Compare the returned text with its length field before copying it; retrieve the full record from the authenticated backend’s `GET /api/posts` response using the same post ID.

## Separate provider publishing

The built-in MCP is a data interface, not a guarantee of social delivery. The browser planner supports manual handoff. Optional provider publishing requires a configured backend, verified connection and supported platform/post type. Use the provider's own connect screen, never share the social account password. If using a third-party MCP package, verify the source and pin an exact reviewed version.

Use [optional publishing setup](MCP-CONNECT.md) and [platform capability notes](website/platforms.html) for the current distinction. Read the provider's own documentation before assuming any free allowance or feature. An assistant saving, reviewing, or marking a post Ready does not prove that a provider accepted or published it.
