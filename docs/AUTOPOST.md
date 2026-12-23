# Posts that go out on their own

This page says how a Ready post of a connected account reaches the platform, what each platform allows, and what is not possible. The platform pages listed at the end were read on 2026-12-23. Platforms change these rules, so check the page again before you rely on a row.

## Where the path stopped before

1. **Schedule** saved the post in the browser, and **Send data to server** or a team save put it in `posts` on the server.
2. The scheduler (`backend/src/scheduler.js`, `runOnce`) found the due post and asked `publishGuard` whether it can be sent.
3. `publishGuard` looked only for a key account (`direct-publishers.js`) or BulkPublish. For an account connected by the platform's own login it answered "No publishing API key is configured. Publish manually." The login in the vault (`channels/oauth-vault.js`) was never used.
4. Photos and videos picked on the device never left the browser, and a carousel or a reel was stopped before sending.
5. `autoPosts` in `app.js` called every account with a publishing queue automatic. It did not know about the login, the permission or the files.

## What happens now

1. The browser sends the post. Files of a post that goes out on its own are copied to the media library of the server, and the post keeps their list in `media_files`.
2. When the post is due, one worker claims it. The claim is a row in `publish_queue`, and the database allows only one open row for a post.
3. The login is opened. It is renewed first when it is near its end.
4. Everything that is not public yet is done: upload, containers, waiting for a video. Waiting does not block other posts. The progress is saved in `auto_publish_runs`, so a restart goes on where it stopped.
5. The step "sending" is saved, and then the one public call is made.
6. The live link, the platform's number of the post and the time are saved in `publish_results`. The first comment follows, where the platform allows it. A comment that fails never makes the post failed.

The code is in `backend/src/channels/auto-publish.js` (rules) and `backend/src/channels/auto-publish-drivers.js` (one driver per platform).

## Rules that keep a post from going out twice

- **Unknown outcome.** After a timeout, a broken connection or a server error in the public call, the post is put on hold. It is never sent again by itself. Facebook, Instagram, Threads, YouTube and TikTok can be asked what happened, so OmniSocial asks after 1, 5, 15, 60 and 360 minutes. For LinkedIn, X and Pinterest a person looks and answers in Queue (`POST /api/queue/:id/resolve-hold`).
- **Tries.** Only errors that can pass are tried again: after 2, 10, 30, 120 and 360 minutes, six tries at most. A refused text, a refused file or an ended login stops at once.
- **Daily limits.** The platform is asked where it has an answer, and our own count of the last 24 hours is used too. A post over the limit waits, for two days at most.
- **Slow files.** A platform has three hours to finish a video.
- **Approval.** The approval rules of the workspace are checked again just before sending. `media_files` is part of what was approved.
- **Accounts.** An account that is paused, that belongs to a person who left the team, or that is no longer an admin's account does not send.

## What each platform allows

| Platform | What goes out | Text | Limit used | First comment | Permission needed |
| --- | --- | --- | --- | --- | --- |
| Facebook Page | text, 1 to 10 photos, 1 video, reel | 63,206 | 30 reels in 24 hours | yes, with `pages_manage_engagement` | `pages_manage_posts`, `pages_read_engagement` |
| Instagram | photo, carousel, reel, story. JPEG only | 2,200 | asked from Instagram, 100 posts in 24 hours | yes, with the comments permission | `instagram_basic` and `instagram_content_publish`, or the two `instagram_business_` ones |
| LinkedIn profile, LinkedIn Page | text, 1 to 20 photos, 1 video | 3,000 | the answer of LinkedIn | yes, when LinkedIn allows it for the app | `w_member_social`, or `w_organization_social` for a Page |
| YouTube | 1 video | title 100, description 5,000 | 100 uploads a day for the whole Google project | no, see below | `youtube.upload` |
| TikTok | 1 video, or up to 35 photos | 2,200 | the answer of TikTok | no, there is no way for an app | `video.publish` |
| X | text, up to 4 photos, 1 video | 280, counted the way X does | the answer of X | yes, as a reply | `tweet.write`, `tweet.read`, `users.read`, and `media.write` for files |
| Threads | text, photo, video, carousel up to 20 | 500 | asked from Threads, 250 posts in 24 hours | yes, with `threads_manage_replies` | `threads_basic`, `threads_content_publish` |
| Pinterest | 1 to 5 photos, 1 video, and a board | 800 | the answer of Pinterest | no, there is no way for an app | `boards:read`, `pins:read`, `pins:write` |

LinkedIn versions live about a year. The version is worked out from today's date (`linkedinVersion` in `oauth-identity.js`), so it does not run out. The old fixed version 202411 is retired. The Graph API version for Facebook and Instagram posts is v27.0.

## What the server owner has to do

- **A public https address.** Instagram, Threads, Facebook and Pinterest or TikTok photos are fetched from the server by the platform. Set `MEDIA_PUBLIC_BASE_URL`, or store media in S3 or R2. Without it the post does not go out, and the app says so. LinkedIn, X, YouTube and TikTok videos are uploaded by the server and do not need it.
- **App review.** Every platform lets a new app post only for its own test accounts until it has checked the app.
- **TikTok.** An app that TikTok has not audited can only post for the account itself ("only me"). Photos need a web address whose domain is confirmed at TikTok.
- **YouTube.** Google once kept videos of unchecked projects private. The upload page no longer mentions that rule, so look at the first real video to see whether it is public.
- **Pinterest.** With Trial access a Pin is visible only to its owner, with 300 writes a day.

## What cannot go out on its own

| Platform or part | Why |
| --- | --- |
| Facebook Group | Meta took the Groups API away in 2024. |
| TikTok Business login | That login is for numbers and comments. Connect TikTok with the normal login to post. |
| Snapchat, Medium, WhatsApp and other platforms without a driver | OmniSocial has no publishing connection for them, or the platform offers none to normal apps. |
| First comment on YouTube | It needs the permission `youtube.force-ssl`, which lets an app manage the whole channel. OmniSocial does not ask for it. |
| First comment on TikTok and Pinterest | Their official interfaces have no way to add one. |
| Instagram PNG or WebP | Instagram takes JPEG only. A file from the media library is changed to JPEG first. A link to another format is not. |
| Polls and similar settings a driver does not know | The post waits for a person instead of going out without them. |

## Answers for the pages

`GET /api/auto-publish` (optional `workspace_id`) gives one answer for everything the person can see. No platform is called.

```json
{ "auto_publish_schema": 1,
  "accounts": [{ "connection_id": 4, "workspace_id": 1, "platform": "Instagram", "account": "studio", "can_publish": false, "how": "login",
    "code": "permission_missing", "step": "Connect the account again and allow posting.", "first_comment": false, "comment_step": "",
    "media": { "needed": true, "images": 20, "videos": 20, "text": 2200, "types": ["post", "reel"], "ok": true, "step": "" } }],
  "posts": { "12": { "can_publish": true, "code": "", "step": "" } } }
```

`POST /api/auto-publish/check` answers `{ can_publish, code, step }` for a post that is not saved yet.

In `app.js`, `autoState(platform, account, post)` gives `{ can, step }`. `autoPosts(platform, account)` and `goesOutByItself(post)` are its yes or no.

`GET /api/queue` rows also carry `code`, `reason`, `help`, `live_url`, `provider_post_id`, `published_at` and `first_comment`. `waiting` lists the posts that are being prepared or tried again, with `next_try_at`.

## Pages read on 2026-12-23

- Meta: developers.facebook.com/documentation/instagram-platform/content-publishing, the Page posts, Page videos and Reels publishing pages, and the Graph API changelog
- Threads: developers.facebook.com/docs/threads, posts, long-lived tokens and reply management
- LinkedIn: learn.microsoft.com/linkedin/marketing, versioning, Posts API, Images API, Videos API and Comments API
- YouTube: developers.google.com/youtube/v3, videos.insert, resumable uploads and quota costs
- TikTok: developers.tiktok.com/doc, Content Posting API: creator info, direct post, media transfer and status
- X: docs.x.com, create post and media upload
- Pinterest: developers.pinterest.com/docs, access tiers. The page about creating a Pin could not be read that day, so check it before the first real Pin.

Nothing here has been tried with a real account. The tests in `backend/test/auto-publish.test.js` use fake platforms.
