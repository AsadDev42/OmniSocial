## API and data boundary

- GET /api/analytics/export.pptx accepts the existing Markdown filters and requires the preview SHA-256 digest. Use the authenticated Personal SQLite query, inclusive Karachi calendar dates, shared report totals, and per-row source. Never take a user or workspace ID from the request.
- Check the digest before generation. Reply 404 on no matching rows, 409 on mismatch and 413 above 240 rows. Never truncate an export. Limit concurrent generation per backend process without affecting other formats. No database writes.
- Produce a no-store presentation attachment in memory with the pinned [PptxGenJS v4.0.1](https://github.com/gitbrent/PptxGenJS/releases/tag/v4.0.1), [MIT license](https://github.com/gitbrent/PptxGenJS/blob/v4.0.1/LICENSE). Native text and tables only; no remote images, embedded files, scripts or clickable data. Use a readable, neutral, violet-accented landscape template with page markers and no new logo.
- Keep source provenance and zero separate from unrecorded metrics. Latest values use the existing Markdown rollup; overlap totals do not count twice. Label 7-day snapshots, not period totals.

## Interface and rollback

- One download home, the existing Analytics report preview. Only a signed-in Personal browser owner with Web Crypto can request the deck; 44px targets, keyboard order, existing desktop/mobile wrapping, and readable live feedback.
- Do not overlap two downloads from one preview. Re-check session and saved browser revision before and after, same as Markdown. Show a short filter-narrowing message for large reports and a usable fallback for older servers.
- No browser dependency or storage change. Revert the added route, preview action, and dependency together to remove the feature. Backend and API updates are separate from Pages.
