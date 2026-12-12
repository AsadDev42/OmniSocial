# OmniSocial — Onboarding (for new users)

Welcome to OmniSocial. This guide will teach you how to run it from day
one: connect accounts, first post, schedule,
outreach and analytics. Each step is short. In total it takes 15-20 minutes.

## Step 0 — Open the tool (1 minute)

1. Open `index.html` in a browser (or use the GitHub Pages link once it is live)
2. The left sidebar has all the sections: Today (dashboard),
   Write a post, Queue, Month (calendar), Brand outreach
   (outreach), My accounts, Connect, Numbers and growth
   (analytics), My team, Saved items (library). The tool has no
   Agents section. The agent teams plan is on the website/AGENTS.md
3. No login is needed. Data is saved in your browser

> Note: if you switch browsers or want to take your data with you, Export it
> from Library and Import it in the new browser.

## Step 1 — Connect accounts (5-10 minutes, optional)

Connecting is not required. Without connecting you can still write posts, use the queue, calendar, outreach and analytics, and publishing is done by copy-paste. Connecting is only for direct publishing.

For real publish/schedule, accounts are connected through BulkPublish (free).
The full detail is in MCP-CONNECT.md. The short version is:

1. Open the **Connect Accounts** section in the tool
2. Each platform's card has a **Connect on BulkPublish** button.
   It takes you to https://app.bulkpublish.com
3. Make a free account there (with email, no card needed)
4. Connect Instagram, LinkedIn, Facebook, YouTube, TikTok, X, Threads one
   by one with OAuth. You never give your password to OmniSocial. The
   login happens only on the platform's own screen
5. Come back to the Connect Accounts section in OmniSocial and tick the
   **Connected** checkbox for each platform, so that the checklist
   is saved
6. If you also want to run it from an AI assistant (Muse/Antigravity), follow
   MCP-CONNECT.md and put the API key in your local `mcp.local.json` (the repo's `mcp.json` has no BulkPublish at all)

> The tool works without connecting too: write the post, put it in the queue,
> copy it and paste it on the platform yourself. For now this is the real method.
> After you connect, the AI assistant will be able to publish/schedule directly.
> Remember that the BulkPublish free plan allows 1 post per day.

## Step 2 — Write your first post (2 minutes)

1. Open **Write a post** from the sidebar
2. Choose a platform (for example Instagram), and set the date and time
3. Write the caption. Below it you will see the character count and that
   platform's limit (X 280, Threads 500, Instagram 2200, LinkedIn 3000)
4. If you have a photo/video link, put it in the media box
5. Keep the status as **Draft** if it is not ready yet, or **Ready** if it is ready
   to post
6. Press **Add to queue** and the post is saved

Shortcut: caption templates are below (Reel hook, Before / after,
Client result, Tutorial, LinkedIn post, Slots post). Click one and it will go into the
composer, then change it as you need.

To send to all platforms at once, press **Copy for all platforms**.
The caption is copied according to each platform's limit.

## Step 3 — Schedule and calendar (2 minutes)

1. Giving a date + time while writing a post is the schedule
2. The **Calendar** section shows the whole month, with each day's
   posts as chips, and today is highlighted
3. In the **Queue**, find any post with search and the status filter,
   edit it, duplicate it, or change its status (draft → review → ready → posted)
4. The dashboard always shows the upcoming posts and the best post
   times for Pakistan:
   - Instagram Reels 7-9 PM, LinkedIn Tue-Thu 9-11 AM,
     Facebook 1-3 PM, YouTube Shorts 6-8 PM, TikTok 7-10 PM,
     X 12-2 PM, Threads 8-10 AM
5. The weekly content plan is also in the Calendar: Monday tutorial reel,
   Tuesday LinkedIn + design, Wednesday before/after, and so on

Once the MCP is connected, tell the AI assistant: "Schedule this post for Instagram and
LinkedIn tomorrow at 9" and it will schedule it through BulkPublish.
Until then, schedule means: the post is ready in the queue/calendar, and at the right time you
copy it and paste it yourself.

## Step 4 — Brand outreach (daily work)

1. Open the **Outreach** section
2. Write the brand's @username, choose which account it was sent from (@pixel_2tech or
   @asadf_creations), and press **Add**
3. What the statuses mean:
   - **sent** — the first DM was sent
   - **followup** — the first follow-up was sent
   - **followup2** — the second follow-up was sent
   - **replied** — the brand replied
   - **closed** — the conversation is over, no more follow-ups
4. The tool reminds you itself: follow-up is due at day 3+, second
   follow-up is due at day 7+. After that, stop
5. Remember the rules: brands/companies only, not influencers; DM in English,
   start with "Hello", no double dash; keep the conversation in the General
   tab, not in Primary

## Step 5 — Check analytics (once a week)

1. Open the **Analytics** section
2. Choose a platform, write the followers and the last 7 days of reach, then **Save**
3. The bar graph shows growth, so you can see which platform is growing
4. In the **Accounts** section you can also save followers/notes for each
   account

## Step 6 — Use the Library

- **Hashtag Bank** — ready hashtag sets for video editing, design, Pixel2Tech, AI video,
  freelance, click = copy
- **AI Prompt Bank** — ready prompts for a caption writer, content ideas, LinkedIn post,
  outreach DM, click = copy
- **Data Backup** — download a backup with Export, restore it with Import

## A simple plan for the first week

- Day 1: connect accounts, tick the checklist, put the first post in the queue
- Days 2-3: get 3 posts ready according to the weekly plan
- Day 4: add 10 brands in outreach
- Day 7: write the followers/reach in analytics, look at the week

## Optional: backend sync (not required)

Without the backend the tool runs in the browser, but team/workspace,
real connection status, server sync, the scheduler publish queue and client
share links do not work without the backend. If you want your data on another device
too, there is an optional backend (BACKEND.md): run/deploy
the backend, then in the tool's Library enter its address, email and password to
log in, and "Send data to server" will sync it. If the backend is off,
the tool keeps running on localStorage, and the backend features above
stay off.

## If something goes wrong

- Can't see a post? Check the search/filter in the Queue
- Data seems to be missing? Use the same browser where it was before,
  or Import a backup
- Publishing is not happening? Direct publish does not exist yet, so use the
  copy-paste method. For the MCP, check the Connect Accounts checklist and the steps in
  MCP-CONNECT.md
- Anything else? README.md and PRODUCT.md have the full detail
