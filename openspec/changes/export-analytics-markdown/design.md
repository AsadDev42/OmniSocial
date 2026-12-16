## Contract and interface

- Keep the Studio toolbar, Close focus/return, 44px targets and live feedback. Require a signed-in Personal owner and Web Crypto for the server action. Local CSV and print remain separate.
- Use GET /api/analytics/export.md with bearer authentication, the same read-only Personal stats selection, inclusive Karachi calendar dates, search, sort and account filters as export.csv. Never accept a caller-supplied user or workspace identity. Retain 0 vs missing values and per-row source.
- The preview sends a SHA-256 digest of the ordered observation arrays, not the records. Reject a different snapshot before returning an attachment. Check the session, browser owner, local storage revision and open dialog again before starting a download.
- Exclude overlapping platform totals from latest metrics, but keep them in observations. Render all user text as inert table content. No claims of live verification.
- Old servers cannot export Markdown; local print and CSV are the fallback. No storage, CSV, provider, role or MCP change. Reverting the isolated route and preview action is sufficient.
