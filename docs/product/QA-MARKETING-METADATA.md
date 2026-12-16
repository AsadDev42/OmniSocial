# Stage 23: marketing metadata and public Pages

This is a focused metadata check, not the full SEO checklist. The candidate
was based on PR #106 (`6df959c`) plus the Pricing/Compare change. Only four
proven sitemap dates were corrected; URLs and crawler intent did not change.

## Finding and fix

The published sitemap still labelled the marketing Home and Pricing as
December 13, and Platforms and Compare as December 15. Home's real product
proof/destinations (PR #105) and the Platforms planning filter (PR #106)
changed on December 16. The candidate's Pricing connection and plan
limits and Compare's provider plan guidance are substantive December 16
updates too. These four now use `2026-12-16`, matching Home's existing
JSON-LD date and the dated comparison copy. Nothing else was redated.

Google's [sitemap guidance](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap)
says that lastmod should reflect a verifiably significant change, not an
arbitrary timestamp. Its [canonical guidance](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls)
recommends using the same canonical URL in HTML and sitemap.

## Verified public responses before this correction

- [Project sitemap](https://asaddev42.github.io/OmniSocial/sitemap.xml):
  HTTP 200, XML with 13 canonical locations and the stale dates noted above.
- [Project robots file](https://asaddev42.github.io/OmniSocial/robots.txt):
  HTTP 200, text/plain; the directive points at the current sitemap.
  However the [origin-root robots URL](https://asaddev42.github.io/robots.txt)
  returned HTTP 404. Per [Google's robots scope](https://developers.google.com/search/docs/crawling-indexing/robots/robots_txt),
  the project-subdirectory file is not a recognized origin-root robots file.
  This is not proof of a crawling block. No edits outside the product repo.
- All 13 exact public sitemap routes returned HTML GET 200, without
  redirects, with matching self-canonical and OG URL. The
  [marketing Home](https://asaddev42.github.io/OmniSocial/website/),
  [Features](https://asaddev42.github.io/OmniSocial/website/features.html),
  [Publishing](https://asaddev42.github.io/OmniSocial/website/publishing.html)
  and [Platforms](https://asaddev42.github.io/OmniSocial/website/platforms.html)
  required a repeat over HTTP/1.1 after initial proxy timeouts. Public
  Platforms included the new Local post planning filter. Home's
  [index alias](https://asaddev42.github.io/OmniSocial/website/index.html)
  also returned GET 200 and correctly selects the slash URL in both its
  canonical and OG metadata.
- The [website OG image](https://asaddev42.github.io/OmniSocial/website/og.png)
  and [Privacy OG image](https://asaddev42.github.io/OmniSocial/privacy-og.png)
  both returned image/png 200. The app alias publicly says noindex; a missing
  project path returned the actual 404 status with a noindex page.
- The candidate source passes all 13 canonical URLs, indexability intent,
  social image records and alt text. The app and 404 stay out of the sitemap.
  The HTTP probe does not confirm indexing, ranking, search submissions,
  social-cache refresh or crawler acceptance.
