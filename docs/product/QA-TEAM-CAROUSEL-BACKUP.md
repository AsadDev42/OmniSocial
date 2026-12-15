# Portable Team Carousel slide backup

15 December 2026 · Draft PR #11. Queue → Team carousel media → Slide backup.

- The download is a private JSON file for one saved Team Carousel, with ordered originals and stable reference links. It excludes post captions, identities, server addresses, authorization tokens, review decisions, and publishing state. Reference links are preserved, not downloaded.
- A signed-in Viewer can export slides they are already allowed to download, but cannot restore. A writer opens an editable Team Carousel, chooses the backup, confirms loading, reviews slide order, and presses Save carousel media. The existing permission, revision, format, and storage checks apply. No provider job is scheduled.
- Export refuses unsaved or mixed-revision data. Import rejects unknown formats, file limits, invalid stable URLs and checksum mismatches. Checksums detect corruption, not authorship. The server still verifies actual image content on Save.
- Loopback product QA: desktop Viewer downloaded a file; mobile Owner cleared the saved slides in the test workspace, tried a corrupt backup and canceled a valid one; neither changed the server. After staged restore and explicit Save, Viewer reopened in a fresh page and downloaded matching original bytes in the original order. A stable HTTPS reference exported without fetching the link, and a reference with a signed query was rejected.
- Limits: PNG/JPEG up to 512 KiB each, 2 MiB stored bytes total, and 2–10 slides. Raw backup file up to 3 MiB. This is not workspace-wide disaster recovery, public client delivery, or live provider publishing.
