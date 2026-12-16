# Social Planner screenshot comparison

Baseline: OmniSocial main after PR #97. Reviewed the supplied Comments, Statistics, and Social Intelligence screens without copying any accounts, posts, or measurements into OmniSocial. Two screenshots show the same Engagement table and are counted once. This is a feature-level comparison, not an assertion that the example offers every metric on every platform.

| Shown workflow | OmniSocial baseline | What still needs to work |
| --- | --- | --- |
| Social connections | Present in the account catalog; all nine are listed. Facebook Groups and LinkedIn account types are separate. | Verify each real permitted provider connection independently. BulkPublish Free is limited to three accounts, one per platform; local planning does not share that limit. |
| Comment moderation by social/account | Partial: Manual Inbox can log a comment or message, search, filter by account/status, and save or copy a reply. | Import authorized real comments, scoped replies and receipts, status/category and date/refresh behavior per network. Do not confuse a local copy with a sent reply. |
| Statistics, account selection and date comparison | Partial: saved Followers, Reach, Engagement, and Posts, per-platform/account selection, 7/30/all, adjacent prior period, and exports. | Exact subsets of accounts, independent dates, and stable shared filter scope through all charts and downloads. |
| Social post performance chart and metrics tables | Partial: existing per-account follower trend and comparison table. | Daily publishing activity chart by network and metric, separate likes/comments/shares/impressions, and comparable trends with explicit time period and availability. Do not substitute reach for impressions. |
| Top-performing posts with media drilldown | Missing as an Analytics view: Queue can store manual post observations. | Verified per-post metrics joined by exact provider post ID, rank by an explicit metric, preview optional media, and open the exact post. Do not make missing values count as zero. |
| Social Intelligence trends | No verified unified live feed equivalent. Competitor evidence is a separate manual workflow. | Start with a free documented public source and preserve source, time and geographic scope. Keep unavailable sources unavailable; full Google/Pinterest/Wikipedia/YouTube feature parity needs independent support checks. |

First increment: Manual Inbox now filters existing local records by exact type and inclusive received dates. It does not fetch comments or send replies. The 320px, 390px, and 1440px checks cover combined account, status, date, and type filters.

Trend increment: Competitors now has on-demand English Wikipedia page-view rankings by UTC date, with published rank, source, retrieval time, and CSV. This is not a country-specific feed, popularity score, or coverage of other trend sources. [Evidence](QA-WIKIPEDIA-RANKINGS.md).

Account increment: Social accounts shows nine requested availability shortcuts and ten more in one disclosure. All use the same Add account editor. Option visibility is not a live connection.

Analytics increment: Choose an exact current interval and an independent earlier comparison. Existing chart, totals, and export follow the selected current dates and preserve missing metrics. [Evidence](QA-ANALYTICS-CUSTOM-DATES.md).

Comments increment: Inbox can read public top-level YouTube video comments when a server owner configures the allowlisted video and restricted API key. The joined browser/server check used disposable test data and fixture upstream replies; live provider verification, replies, moderation, and other networks are not claimed. [Evidence](QA-PUBLIC-YOUTUBE-INBOX.md).

Top posts increment: Analytics ranks manually recorded Personal Queue reach, saves, or clicks and opens the exact saved post. The section does not infer any unrecorded engagement or provider metrics. [Evidence](QA-ANALYTICS-TOP-POSTS.md).

Multi-account increment: Analytics reports can select two to ten exact named accounts with the current dates, search and sort. Local CSV and the supported backend report formats use that exact subset. Existing single account and older-server local export behavior remain available. [Evidence](QA-ANALYTICS-ACCOUNT-SUBSET.md).

Reference: [HighLevel Comments](https://help.gohighlevel.com/support/solutions/articles/155000006433-social-planner-manage-comments), [Statistics](https://help.gohighlevel.com/support/solutions/articles/155000004101-social-planner-statistics), [Social Intelligence](https://help.gohighlevel.com/support/solutions/articles/155000009251-social-intelligence-in-social-planner), and [BulkPublish free limits](https://www.bulkpublish.com/pricing/).

### Buffer content feed follow-up

The Library can import a user-selected RSS or Atom file locally and start a Personal draft from one explicitly reviewed article. The workflow does not connect a live feed, refresh articles, send a message, or add a publishing schedule. [Real browser checks](QA-OFFLINE-FEED-DRAFT.md).

Two local increments: Library can generate a reviewed Public webpage draft link, and Analytics can summarize unambiguous device records of the action “Mark as posted” by network and Karachi day. Neither feature imports browser history, schedules a post, or manufactures an external publishing or impressions result. The browser extension and OS Share sheet remain separate gaps.
