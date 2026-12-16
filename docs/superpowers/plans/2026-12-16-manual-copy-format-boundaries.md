# Manual copy format boundaries implementation plan

> Build against [the OpenSpec delta](../../../openspec/changes/manual-copy-format-boundaries/specs/manual-copy/spec.md).

**Goal:** Copy the prepared content faithfully when the creator needs to paste it into YouTube or Mastodon by hand.

**Architecture:** Keep the existing Compose copy dialog and Queue bulk action. Use the same eligibility and validation as the saved Personal YouTube title, and keep OmniSocial's existing Mastodon scheduling cap distinct from the actual server. No runtime dependencies, migration, provider operation or publisher changes.

- [x] Write a browser test that opens Caption tools, selects destinations, checks the exact labeled preview and real clipboard, recovers from failed copy, and verifies Queue bulk copy after reload.
- [x] Write a local API test: save a Mastodon draft over 500, read the same content, refuse Ready without misreporting the destination cap, and allow the normal 500-character boundary.
- [x] Update the existing Compose/Queue functions in `app.js` and clarify the unchanged Mastodon scheduling validation in `backend/src/app.js`. Keep pasted content as text, not markup. Reuse native dialog, statuses and visual tokens.
- [x] Run browser QA at narrow/desktop widths, the existing caption and title regressions, and strict OpenSpec. Verify HTML and branding are untouched.
