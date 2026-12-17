# Reach Free Tools from the marketing site

Baseline: `bdbc7966` / r234. The existing character counter, UTM builder
and best-time calculator were reachable from their Tools hub, but the
marketing menu had no link leading visitors there. Reproduced at 320 and
1440 CSS pixels.

The Resources/Menu disclosure on each of the 10 marketing pages now has
one visible Free tools entry. It opens the existing hub; the app, builder,
brand, tokens, provider limits and live site deployment are not changed by
this patch.

**Local Chromium:** At 320px touch, 861px and 1440px keyboard, opened the
existing menu on all 10 pages and checked the entry stayed fully on-screen.
Followed Home → Free tools → Build UTM links. Copied a synthetic campaign
URL, retaining its original query parameter and hash. The clipboard
matched the exact result, with no request to its destination or other
external services. See `scripts/qa_marketing_free_tools_entry.py`.
