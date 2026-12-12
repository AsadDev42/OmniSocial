# OmniSocial — Launch, Asad's steps only

The code is ready. Below are only the steps that Asad has to do himself,
in order. After each step there is a **Verify**: if you see it, go to the next step;
if you do not, stop there and report the problem, do not go further.

The honest points first, three of them:

- Never send a password, API key or secret in chat, Git, a screenshot or to anyone.
  Write a password only on that site's own screen.
- BulkPublish's free plan has a limit: **3 channels, 1 post per day**. All the
  accounts cannot be connected together for free, so in Step 2
  choose the most important channels first. Taking a paid plan is not required.
- The backend is optional. If you skip Step 3, the tool runs fully in the browser,
  only sync, team and scheduler will not work.

## Step 1 — Turn on GitHub Pages

1. Open the repo: https://github.com/AsadDev42/OmniSocial
2. Go to the **Settings** tab, then **Pages** in the left menu.
3. Under "Build and deployment", set Source: **Deploy from a branch**.
4. Set Branch: **main**, folder: **/ (root)**, then **Save**.
5. Wait 1-2 minutes.

**Verify:** all four of these links should open, and none should give a 404:

- Tool: https://asaddev42.github.io/OmniSocial/
- Website: https://asaddev42.github.io/OmniSocial/website/
- Help / Privacy / Terms: `.../OmniSocial/help.html`,
  `.../OmniSocial/privacy.html`, `.../OmniSocial/terms.html`

If you see an old page, hard refresh (Ctrl+Shift+R). In the website
footer, a **Terms** link should show up next to Privacy.

## Step 2 — BulkPublish account and OAuth for each social once

The full flow is in `MCP-CONNECT.md`. In summary:

1. Make a **free** account at https://app.bulkpublish.com. Set the password
   yourself, do not give a card, do not take a paid plan.
2. Go to Channels/Accounts in the dashboard. The free limit is 3 channels,
   so choose the 3 most important first (for example the main Instagram,
   Facebook Page, LinkedIn Page). The rest later, within the limit.
3. Press Connect on each channel. The platform's own login/permission
   screen will open — that is the OAuth. Log in there and give permission.
   The password does not go to BulkPublish or OmniSocial.
4. Each account is connected only **once**. It will ask again only
   when the platform itself ends the access.
5. The honest limits: Facebook Group is manual for now, WhatsApp
   Business is for messages only (not feed posts), Reddit
   is not confirmed in BulkPublish's list. The detail is in the table in
   `CONNECT-TEAM.md`.
6. Take the API key from Settings/API. The key will go to only two places: your local
   MCP config, and the Render env vars in Step 3. Nowhere else.
7. In the OmniSocial tool's **Connect** section, put the Connected mark only
   on a channel that has really connected.
   Do not put the mark on one that has not connected.

**Verify:** the chosen channels should show as connected in the BulkPublish dashboard,
and when you tell the assistant "show me the list of my connected social accounts"
the channels you connected should come up.
If the list is empty, first check the dashboard, then whether the API key is placed correctly in the local
config, then restart the assistant.

## Step 3 — Deploy the backend on Render (optional, for sync/team/scheduler)

1. Make a free account on render.com and connect it with GitHub.
2. **New Web Service**, repo `AsadDev42/OmniSocial`,
   **Root Directory: `backend`**.
3. Build command: `npm install` — Start command: `npm start`.
4. In Environment, first add these required vars:

   | Var | Value |
   |---|---|
   | `NODE_ENV` | `production` |
   | `HOST` | `0.0.0.0` (without this the backend will not open from outside) |
   | `JWT_SECRET` | a long random string, at least 32 characters |
   | `TOKEN_ENCRYPTION_KEY` | a random key of 64 hex characters. **Never change it**, if it is changed the connected accounts will ask to be connected again. Keep it safe in a password manager |
   | `CORS_ORIGINS` | `https://asaddev42.github.io` |
   | `TRUST_PROXY` | `1` |

   Render gives `PORT` itself, do not set it. How to make the secrets
   is written in `backend/.env.example`.
5. Deploy. You will get an address, for example
   `https://omnisocial.onrender.com`.
6. Open the tool, and in the Backend part of the Library enter that address,
   your email and a password, and press **Create account**, then
   **Send data to server**.
7. Now add the publish vars and deploy again:

   | Var | Value |
   |---|---|
   | `BULKPUBLISH_API_KEY` | the key from Step 2, only here |
   | `BULKPUBLISH_OWNER_USER_ID` | your user's id in the backend. The first account is usually `1`, but do not enter it by guessing — after logging in, have the assistant confirm the id. If this is empty, the scheduler deliberately publishes no post, and everything stays copy-paste |

8. Optional vars, only if needed: `BULKPUBLISH_API_URL`,
   `BULKPUBLISH_CONNECT_URL`, `BULKPUBLISH_REFRESH_URL`,
   `BULKPUBLISH_VERIFY_URL`, `UPLOAD_POST_*`, `ANALYTICS_API_URL`,
   `ANALYTICS_API_KEY`, `AUTH_WEBHOOK_URL`, `AUTH_WEBHOOK_SECRET`.
   Keep `ALLOW_DIRECT_TOKEN` empty. `OMNI_USER_ID` is only for the MCP on your own
   computer, it is not needed on Render.
   The full list is in `backend/.env.example`.
9. After your and the team's accounts are made, set
   `ALLOW_REGISTRATION=0` and deploy again, so that no one from outside
   can make a new account. Note: after that only people whose account
   already exists will be able to join the team.

**Verify:** open `https://<your-address>/health` in a browser —
a correct response should come. Then log in to the backend in the tool and send
the data, log in on another browser/device and press **Get data from server**
— the same posts should show up. In the Connect section, an account will show
**Connected** only when real confirmation comes from the provider;
pressing OK alone does not show connected, it stays pending — this is
deliberate, a false connected is not shown.

**Remember the limit:** on Render free the disk is temporary, and on restart or
redeploy the SQLite database can be lost. So keep exporting backups
from the tool. If you always want the database safe, the route is a persistent
disk/volume (the Fly option in `BACKEND.md`),
and that decision and cost will be yours.

## Step 4 — Sitemap in Google Search Console and Bing

The sitemap address:
`https://asaddev42.github.io/OmniSocial/sitemap.xml`
(it has the website, help, privacy and terms).

1. In Google Search Console add the property:
   `https://asaddev42.github.io/OmniSocial/` (URL-prefix).
2. Complete whichever verification method you get. If you get the HTML file or meta
   tag method, give that code to the assistant; putting the file/tag in
   is the assistant's job — that code is not a secret,
   but still give it only to the assistant, not on a public place.
3. In the left menu **Sitemaps**, write `sitemap.xml` and Submit.
4. In Bing Webmaster Tools, **Import from Google Search Console**
   is the easiest. If not, add the site and submit the same sitemap.

**Verify:** the sitemap status in GSC should show **Success** and the discovered
pages should include website/help/privacy/terms. In Bing the
sitemap should show as processed. Indexing can take a few days,
and it is not guaranteed — you can see each page's status with URL Inspection. The tool page (`/OmniSocial/`) is deliberately noindex,
it will not be indexed, and this is not a mistake.

## Step 5 — First test post

1. Choose a post that you really want to publish, not spam in the name of a test.
   The free limit is 1 post per day, so pick the first post carefully.
2. In the tool, write the post, choose the **exact account** that was
   connected in Step 2, set the time 10-15 minutes ahead, and set the status to
   **ready**. If the backend is running, send the data to the server.
3. Let the time pass. The backend scheduler checks every minute.

**Verify:** go to the platform and look at the real post — the right account, the right
caption, posted only once. In the tool's queue the post should show
**posted**. If the post stays in copy-paste, the reason is written in the queue
(no key, no owner id, or account not
connected) — read the reason and fix that step, do not post again
or it may be duplicated. If there is no backend, do this same test with
copy-paste: copy the caption and post it yourself, set the status to posted.

## Step 6 — Team invite

Backend login is required, the team does not work without the backend.

1. Open the **My team** section in the tool. The workspace is created
   automatically on the first login.
2. In **Add member**, enter their email and choose a role. Keep a new person as
   **editor** first; give admin only to someone you fully trust.
3. **Invite**. The token will appear on screen only once — send it only to that
   person (by WhatsApp or email), not in a public place. The token
   expires in 7 days.
4. That person makes a backend account with their email and logs in
   (if you closed registration in Step 3, the account must already
   exist), then in the Team section enters the workspace number and token and
   presses **Join team**.

**Verify:** the person should show in the members list with the right role.
Then the real test: the editor sends a post to **review**, and you make it
**ready** as admin/owner — an editor cannot approve on their own, the backend
stops it. To remove someone, remove them from the members list,
and access closes at that moment.

## Launch is done when all of these are ticked

- [ ] Pages live: tool, website, help, privacy, terms are opening
- [ ] BulkPublish free account, the required channels connected with OAuth
- [ ] The API key is only in the local config and Render env, not in Git
- [ ] (Optional) Render backend `/health` is fine, syncing with the tool
- [ ] Sitemap in GSC and Bing is Success/processed
- [ ] The first real post is on the right account, once, posted in the queue
- [ ] (Optional) A team member joined, the editor review → owner ready test passed
- [ ] The first backup exported from the tool and kept in a safe place
