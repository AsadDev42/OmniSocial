# Carousel draft recovery after Queue Edit

15 December 2026, draft PR #11. Local browser checks at 390px and 1440px.

- Reproduced: opening a queued post in Edit and then selecting Cancel restored the caption of an independent Personal draft but its slide controls disappeared. The same restore path also runs after Save.
- Fixed: the edit stash now carries the Personal draft's ordered slide references and selected slide. Restoring it uses the existing device originals, not the queued post's media. The Carousel test compares restored original bytes and tests reload after Cancel and after Save of the queued post.
- Prevent the legacy Personal draft slide loader from applying while a Team workspace or queued post is active, and discard late reads that no longer match the current composer state.
- Settings distinguishes Personal JSON from originals. Queue → Team carousel media is the existing signed-in path for single original downloads, not a portable binary backup or a public share.
- Regression: JSON backup and conflict checks at both viewport widths, separate loopback Team Carousel owner-to-viewer exact bytes and approval boundary, 500/500 backend tests. No authenticated hosting or provider delivery was used.
- Active-Team regression at 390px and 1440px: Settings exports the independent Personal draft while the Team draft is open; JSON excludes Team content and the signed-in token. Import declines to replace the open Team draft. After returning to Personal, confirmed restore changes only the Personal draft. The local fixture uses a synthetic connection; no real login, publish, or sync provider was called.
