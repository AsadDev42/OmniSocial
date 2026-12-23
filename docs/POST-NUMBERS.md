# Where the numbers of a post come from

The platform pages listed at the end were read on 2026-12-23. Platforms change these rules, so check the page again before you rely on a row.

## What happens

1. A post is posted, and its live link is saved with it.
2. When an editor opens Analytics and is signed in to the server, the app asks the server once for the posts that are due.
3. The server finds the post on the platform through the connected account and asks the platform's official API. It never opens the live link.
4. Only numbers the platform really gave are saved. A refused or failed answer keeps the old numbers.
5. The card and the Queue show "From Instagram, 2 hours ago" or "Typed in".

Limits: at most 25 posts and 12 accounts in one call, a short pause between calls, each post at most once an hour. Posts older than 90 days are asked again once a week.

Without a server, numbers are typed in by hand.

## What each platform gives for one post

| Platform | Reach | Saves | Clicks | Other | Permission needed |
| --- | --- | --- | --- | --- | --- |
| Instagram | yes | yes | no | views | `instagram_manage_insights` or `instagram_business_manage_insights` |
| Facebook Page | yes | no | yes | views | `pages_read_engagement` and `read_insights` |
| LinkedIn profile | yes | yes | yes | | `r_member_postAnalytics` |
| LinkedIn Page | yes | no | yes | | `rw_organization_admin`, as an admin of the Page |
| Pinterest | no | yes | yes | impressions, shown as views, last 90 days | `boards:read` and `pins:read` |
| TikTok Business | yes | no | no | views, 24 to 48 hours late | TikTok Business login |
| TikTok | no | no | no | views | `video.list` |
| Threads | no | no | no | views | `threads_basic` and `threads_manage_insights` |
| YouTube | no | no | no | views | read access to the channel |
| X | no | yes, as bookmarks | yes, own posts of the last 30 days | impressions, shown as views | the user's own X app |
| Google Business Profile | no | no | no | numbers of a single post ended on 20 February 2023 | |
| VK | no | no | no | views | |
| Reddit, Tumblr, Farcaster, Dribbble | no | no | no | type them in | |

Views are never saved as reach. A post that has views and no reach is ranked by views, and the number says "views".

Instagram and Facebook numbers can arrive up to 48 hours late. Instagram gives story numbers for 24 hours only.

## What needs approval first

Meta (Instagram, Facebook, Threads), LinkedIn, TikTok and Pinterest let an app read other people's accounts only after they approve the app and the permissions above. Until then it works for accounts that have a role in the developer app.

Two logins do not ask for the permission yet, because asking for one that is not approved can stop the login:

- Facebook Page: `read_insights`
- LinkedIn profile: `r_member_postAnalytics`

Add them in `backend/src/channels/oauth-vault.js` after approval, then connect the account again.

## Official pages

Read on 2026-12-23:

- Instagram post: https://developers.facebook.com/docs/instagram-platform/reference/instagram-media/insights
- Instagram account: https://developers.facebook.com/docs/instagram-platform/api-reference/instagram-user/insights
- Facebook Page: https://developers.facebook.com/docs/platforminsights/page and https://developers.facebook.com/documentation/pages-api/platforminsights/page/deprecated-metrics
- Threads: https://developers.facebook.com/docs/threads/insights
- LinkedIn profile: https://learn.microsoft.com/en-us/linkedin/marketing/community-management/members/post-statistics
- LinkedIn Page: https://learn.microsoft.com/en-us/linkedin/marketing/community-management/organizations/share-statistics
- YouTube: https://developers.google.com/youtube/v3/docs/videos
- TikTok: https://developers.tiktok.com/doc/tiktok-api-v2-video-query
- X: https://docs.x.com/x-api/fundamentals/metrics
- Pinterest: https://developers.pinterest.com/docs/api/v5/pins-analytics/

Not confirmed on the official page, check before relying on them: TikTok Business (the page did not load, the row comes from a search summary), Google Business Profile (search summary), and VK, Reddit, Tumblr, Farcaster and Dribbble (from the code of the app).
