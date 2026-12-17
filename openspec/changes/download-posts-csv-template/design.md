## Decision
Use the existing plain action treatment beside the posts uploader. Mount it without increasing the near-limit static HTML file. Generate fixed headers and one example row using the existing cell quoting/escaping and UTF-8 BOM download helper, with CRLF records and only the platform, caption, timezone and Draft status filled. The download does not read user data. Confirmation remains the canonical importer, and duplicate policy is unchanged.

## Acceptance plan
Enter Library from a new local browser, download the actual file, then upload those exact bytes in another fresh context. Check header encoding and safe cells, row preview, default Cancel, explicit import, persistence, and rejection of a duplicate. Verify a single action at 320, 390 and 1440px.
