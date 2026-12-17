# Posts CSV: review the exact destination before import

**Baseline:** r280 `09bfead`. Tests used only synthetic browser-local data and the canonical Library posts CSV importer. They did not schedule or send any posts.

| Journey | Before | After |
| --- | --- | --- |
| Queue → Library CSV → exact post in Compose | A row naming an Instagram-only handle on YouTube looked like a normal destination in the review. Opening the saved row showed that the account was unavailable on YouTube. | The review warns on the exact line, names YouTube, and tells the user how to resolve the account before marking Ready. The original account and platform stay on the draft. |
| Valid mixed channels and dates | Instagram and YouTube account choices were scoped in Compose. Equivalent UTC/Karachi times produced duplicate notices. | An exact account alias on the right network is not flagged. UTC/London/New York dates and times, multiline caption, first comment and YouTube title remain intact; a blank handle stays blank. |
| Malformed file, row exclusions and canceled import | No posts are saved before confirmation. | Verified again: a malformed quoted file does not import. The mixed preview excludes duplicate, invalid-date, extra-field and Team rows. Cancel saves nothing; explicit retry saves four exact Personal drafts and Queue shows all four after reload. |

No provider requests occurred at 320, 390 or 1440px. The new test is `scripts/qa_post_csv_account_scope.py`. This does not verify Team or Google Sheets import, editable column mapping, competitor-specific export formats, hosted scheduling or delivery.
