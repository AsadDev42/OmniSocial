# Manual publishing and server delivery handoff

Baseline: main after #77. A synced Personal YouTube Ready post offered **Mark as posted**, but the status action intentionally rejects synced Personal posts. The Publishing guide also omitted the separate title and gave no direct link to the actual setup form.

- The guide now links to **Settings → Account and sync**, labels **Backend address** correctly, and explains copying the saved Personal YouTube title separately from the description.
- Browser-only Ready posts still have **Mark as posted**. A synced Personal Ready post instead uses **Review delivery** for the exact server ID. A cached post without an active sign-in links to the existing sign-in form; other views link to Queue. Copying a title or opening delivery activity does not mark the post sent.
- No authorization, API, storage, scheduler, approved assets, theme, or Calendar changes.

## Local checks

- `scripts/qa_publishing_handoff_modes.py`: Chromium at **320px and 1440px**, guide link to the real form before any API calls; title and description clipboard contents; distinct synced and local actions; delivery uses server ID 73, not browser ID 922 or the nearby server record; no network writes. The delivery API responses were fixtures, not real provider receipts.
- `scripts/qa_publishing_guide.py`: Chromium at **320px, 390px and 1440px**, existing manual handoff, date checks, explicit confirmation and stable local Posted evidence.
- Approved asset/page/manifest check, JS syntax and strict OpenSpec pass.

Recording a manual publication on a synced Personal post is still a separate implementation. No hosted backend, social API or outbound publication was tested.
