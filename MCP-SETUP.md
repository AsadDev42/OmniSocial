# MCP Setup — all socials through one MCP

There is no need to build a separate MCP for each platform. One MCP server manages all the platforms
(Instagram, LinkedIn, Facebook, YouTube, TikTok, X, Threads).
You only connect the accounts, and the rest (post/schedule/analytics) happens through the MCP.

The status right now: no MCP is connected, publishing is copy-paste.
The three options below are ready, and making an account and connecting it
is Asad's step (the full flow is in MCP-CONNECT.md). Besides these, there is also the MCP server of the
optional backend (`backend/mcp-server.js`, 14 tools),
which serves posts/accounts/outreach from the database; it does not publish,
it is for data.

## Option 1 — BulkPublish (FREE, recommended)
- 15 platforms, MCP server included, free account: https://app.bulkpublish.com
- Free plan limit: 3 channels, 1 post per day (COMPETITORS.md)
- Hosted MCP: https://mcp.bulkpublish.com/mcp
- Local: npx -y @bulkpublish/mcp-server@PIN-EXACT-VERSION (pin the exact version, without a version npx runs new code every time)
- Tools: create_post, list_channels, upload_media, get_analytics, inbox (DM/comments)

## Option 2 — Upload-Post MCP
- Repo: https://github.com/Upload-Post/upload-post-mcp
- Hosted: https://mcp.upload-post.com/mcp (OAuth)
- TikTok, Instagram, YouTube, LinkedIn, Facebook, X, Threads + Instagram DM replies

## Option 3 — PostFast MCP
- Repo: https://github.com/peturgeorgievv-factory/postfast-mcp
- Hosted: https://mcp.postfa.st/mcp (OAuth), local: npx -y postfast-mcp@PIN-EXACT-VERSION (pin the exact version)
- 11 networks, comments inbox too

## Steps
1. Make a free account on BulkPublish.
2. Connect Instagram, LinkedIn, Facebook, YouTube, TikTok, X, Threads there (OAuth, do not give a password).
3. Take the API key, copy `mcp.local.json.example` to `mcp.local.json` and put
   the key there. The tracked `mcp.json` has no BulkPublish server
   at all (it has the OmniSocial server of this project, Upload-Post and PostFast).
4. Add your local config in Muse / Cursor / Antigravity.
5. Then say: "Schedule this post for Instagram and LinkedIn tomorrow at 9" — the MCP will do it.

## Note
- Direct LinkedIn/Instagram APIs are not available to ordinary users, which is why these MCP services come in between. The account is connected through the provider's own connect screen. <!-- Cycle 28 (729) -->
- Never give a password to any tool, connect through the provider's connect screen.
