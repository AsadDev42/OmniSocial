# Bring a shoot from Library to Calendar

1. Product QA: import real PNG files via Library and check that a creator can select specific originals in order, not just attach a single preview. Check current Calendar and Queue contracts before writing code.
2. Core loop: select two to ten local images in Saved media → inspect selection order → confirm replacement if needed → preview one exact recipient at a time → save dated Personal Draft or local Ready → Queue original downloads and existing Calendar feed. Preserve the cover, media bytes, caption, variant recipients, timing and previous draft on cancel.
3. Contracts: no new route, dependency, platform, team permission or schema. Reuse native controls for keyboard focus, OPFS/IndexedDB, the existing Compose strip, manual Ready status and Calendar lead. Verify source record and exact stored length before attachment. Separate missing originals, stale drafts and denied draft snapshot writes.
4. Proof: staged browser fixture at 320/390/1440px with exact decoded preview/original downloads; adjacent Calendar/feed, draft conflict and composer edit/reload; no external requests.
