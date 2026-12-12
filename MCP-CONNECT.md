# MCP Connect — connect all your social accounts to AI with BulkPublish

With this guide you will connect your AI assistant (Muse, Antigravity, Cursor) to
OmniSocial's social accounts. Then you only have to say: "schedule a post
for tomorrow at 9" and the AI will do it through the BulkPublish MCP.

The honest status first: this setup has not been done yet. Until you make an account and connect
with OAuth, publishing is copy-paste (write the post in the tool, copy the
caption, paste it on the platform). This guide is that connect step.
The BulkPublish free plan allows 1 post per day; if you need more,
the backup options are below.

**The most important rule:** the API key stays only in your own local config.
The key never goes to Git/GitHub, and you never send it to anyone.
You also never give a password to any tool — accounts are connected through the provider's
(BulkPublish) own connect screen, and OmniSocial never asks for a
password. <!-- Cycle 28 (729) -->

## The flow at a glance

1. A free account on BulkPublish
2. Connect all social accounts with OAuth
3. Take the API key and put it in your local `mcp.local.json`
4. Add the MCP in the AI assistant
5. Check with a test command, then start the daily work

## Step 1 — BulkPublish free account

1. Open https://app.bulkpublish.com
2. Make a free account with email (no card needed, do not take a paid plan)
3. Log in and go to the dashboard

## Step 2 — Connect social accounts with OAuth

In the BulkPublish dashboard, go to the Channels/Accounts section and connect
them one by one:

- Connect each platform according to the table below. 16 platform types are connected directly from BulkPublish, Reddit goes through Upload-Post, WhatsApp Business goes through Upload-Post for messages only, and Facebook Group is manual for now.

On each connect, the platform's own login/permission screen will open. Log
in there and give permission — this is OAuth. The password does not go to BulkPublish or
OmniSocial, it goes only to the platform.

Once connected:
1. Open the OmniSocial tool and go to the **Connect Accounts** section
2. Tick the **Connected** checkbox for each connected platform
3. The checklist is saved in the browser and will show next time too

## All platforms, with the truth about MCP support

The tool has 19 platform types in total: they are in the connect rows, composer, live preview,
accounts, analytics and best time. The character limit is the composer's
limit. In some places the real limit depends on the type of post, for example on YouTube this is the
description limit and the title is 100 characters, and the limits for Snapchat and
Mastodon are approximate or depend on the instance.

The platform-wise table is in one place only: see the "19 platform types" table in CONNECT-TEAM.md.


The honest points:

- BulkPublish's own supported list has 15 platforms. Facebook Page
  and LinkedIn Profile/Page come inside the same Facebook/LinkedIn connection,
  so they are counted separately in the table. Facebook Group and WhatsApp
  Business are not in that list. Reddit was in the old guide but is not in the new
  supported list, so it is not written as confirmed.
- On Upload-Post, WhatsApp Business is for messages and templates, it does not publish
  feed posts. Broadcast goes only to people who have opted in.
- For Facebook Group there is no confirmed MCP route yet. In the tool you can write the
  post, schedule and preview it, but publishing is manual for now.
  Direct Meta OAuth is on the roadmap.
- Bluesky connects with an app password, Telegram with a bot token and Discord with a server bot.
  The real password is not given anywhere.

## Step 3 — Take the API key

1. In the BulkPublish dashboard, go to the Settings / API section
2. Generate/copy the API key
3. Do not write the key anywhere public — not in Git, not in chat,
   not in a screenshot

## Step 4 — Put the key in mcp.local.json (local only)

The truth: the repo's tracked `mcp.json` has no BulkPublish server at all.
It has only three servers: the OmniSocial server of this project (`backend/mcp-server.js`),
Upload-Post and PostFast, and there is no key in it. The BulkPublish template
is `mcp.local.json.example`. Copy it to `mcp.local.json`
(this name is in gitignore) and put the real key there:

```json
{
  "mcpServers": {
    "bulkpublish": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "@bulkpublish/mcp-server@PIN-EXACT-VERSION"],
      "env": { "BULKPUBLISH_API_KEY": "YAHAN_APNI_KEY_DAALO" }
    }
  }
}
```

- In place of `PIN-EXACT-VERSION`, write the real exact version that you have
  verified; without a version, npx runs new code every time
- This file stays only on your machine and never goes to Git
- Never put a key in the tracked `mcp.json`
- There is a hosted option too: `https://mcp.bulkpublish.com/mcp` (with OAuth),
  which you can use where the client supports it

Backup options (if BulkPublish ever goes down):
- Upload-Post MCP: https://mcp.upload-post.com/mcp
- PostFast MCP: https://mcp.postfa.st/mcp

## Step 5 — Add the MCP in the AI assistant

### Muse / Muse
- In the MCP settings, add the `bulkpublish` server above
  (command `npx`, args `-y @bulkpublish/mcp-server@PIN-EXACT-VERSION` with the exact version, the API key in env)
- Restart the assistant so the new MCP loads

### Antigravity
- In the MCP config file `~/.gemini/config/mcp_config.json`, add the same
  `bulkpublish` server
- Or add it from Antigravity's MCP store and put the key there

### Cursor / other clients
- In the client's MCP settings, add the same command/args/env

## Step 6 — Test commands

Test these first, one by one:

1. "Show me the list of my connected social accounts"
   — Instagram, LinkedIn and so on should show up
2. "Schedule this post on Instagram for tomorrow morning at 9: [caption]"
   — the schedule should be confirmed
3. "Show this week's scheduled posts"
4. "Show Instagram analytics for the last 7 days"
5. "Show new comments/DMs in my inbox"

If all of them work, the setup is complete. If a test fails, check these first:
is the account connected in BulkPublish? Is the API key correct?
Did you restart the assistant?

## Daily work you can do by speaking after connecting

- "Schedule the reel on Instagram and TikTok for this evening at 7"
- "Shorten this caption for LinkedIn and post it tomorrow at 10"
- "Which post did best this week, show analytics"
- "Draft replies to the new comments, send only with my approval"
- "Schedule the ready posts in the queue at the best times"

## Safety rules

- Never put the API key in Git, chat, a screenshot or any website
- A password goes only on the platform's own OAuth screen, nowhere else
- Spending money or sending messages outside is always with your approval
- Client information is never used, no client is contacted
- The free plan is enough to start (1 post per day), there is no need to buy a paid plan. If the
  limit is tight, Upload-Post is the backup, and still no money
- The optional backend (`backend/`) is separate from this: it is for data sync and
  the scheduler, publishing will still be through the BulkPublish MCP;
  if there is no key in the backend, posts go to the copy-paste queue there as well
