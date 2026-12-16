# Public trend research: Wikipedia page views

## Findings

The platform's Analytics reports owned account and post records; Competitors compares recorded observations and looks up public Bluesky profiles. Neither was a public, date-specific ranked topic list with source provenance. Do not count manual competitor records, niche examples, or purchased integrations as equivalent to a multi-source Trends dashboard.

| Source | Official no-login evidence and limits |
| --- | --- |
| Wikipedia | The [Wikimedia Analytics API](https://doc.wikimedia.org/generated-data-platform/aqs/analytics-api/reference/page-views.html) supplies public top-view rankings by project/date. Its [access policy](https://doc.wikimedia.org/generated-data-platform/aqs/analytics-api/documentation/access-policy.html) provides CC0 data and asks browser clients to identify themselves with Api-User-Agent. English Wikipedia is a project, not a country. This integration does not use [country data](https://doc.wikimedia.org/generated-data-platform/aqs/analytics-api/concepts/country-data.html), which has separate coverage/privacy constraints. |
| Google | [Trending Now](https://trends.google.com/trending) is an official public browsing route; [Google documents CSV export for Explore charts](https://support.google.com/trends/answer/4365538). Its [official API is in alpha with an application](https://developers.google.com/search/apis/trends). No automatic Google data read or assumed unrestricted access. |
| Pinterest | The [Trends endpoint](https://developers.pinterest.com/docs/analytics-and-reports/trends/) has region and relative search interest. Pinterest's [authentication guide](https://developers.pinterest.com/docs/getting-started/set-up-authentication-and-authorization/) requires a valid identity and permissions. No unauthenticated Pinterest connector. |
| YouTube | [Most popular videos](https://developers.google.com/youtube/data/reference/rest/v3/videos/list) are region-specific and require an API key. [Search](https://developers.google.com/youtube/data/reference/rest/v3/search/list) returns matching content, not the top search queries nor historical volume. No claim of YouTube video, search, or channel-trend parity. |

## Small release plan and completed path

1. Add one Wikipedia page-view lookup to **Competitors → Public API sources**. Date is a completed UTC day, defaulting to two days ago to give the source time to publish. Opening the panel or editing the day makes no requests.
2. The user's Load action requests only the fixed Wikimedia endpoint and parsed date. No cookies, referrer, credentials, or workspace records are sent; redirects are refused. Use Wikimedia's date, project, original rank and count rather than treating English as a country or inventing a novelty score. Show the first 20 eligible ranks, a UTC retrieval stamp, and the exact source link.
3. Export only visible rankings from the matching result with date, retrieved-at time, world/project scope and source URL. Keep results in memory, separate from competitor records. Stale requests, bad or oversized responses, missing dates and outages must never show an old or guessed result.

## QA evidence

- Direct public HTTP test: the December 12, 2026 UTC English Wikipedia source returned 200, 1,000 ranked rows and 55,757 bytes, no login or credentials. Endpoint headers allow browser CORS and the Api-User-Agent header.
- Browser fixture checks at 320, 390 and 1440px with external network blocked: no request until Load, correct request fields, rank/date/source, visible row and CSV equality, literal markup and spreadsheet-formula protection, missing/empty/rate-limited/malformed/oversized/network results, stale request protection, and no changes to saved competitor notes. The captured real Wikimedia JSON was replayed in-browser as a response fixture at 1440px and rendered 20 eligible results. Hosted/public browser requests are not certified here.
