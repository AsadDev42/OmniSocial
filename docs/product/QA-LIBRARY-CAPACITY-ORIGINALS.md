# A full Library keeps Queue originals

**Before:** r266 let the 41st upload replace the oldest Library entry and erase its binary. Two 390px Chromium runs reproduced a real saved carousel losing its first original after the UI said “Saved 1 file.” The same slide no longer downloaded after reload.

**After:** A full Library tells the person to remove an item. An oversized batch is rejected before writing any new binary. “Save to Library” also stops at the limit without changing the attachment in Compose. Removing a chosen unreferenced file frees a slot; the next upload can use it. If another tab fills the last slot while a file is being read, the final save leaves existing entries and originals unchanged and cleans up only that rejected new file.

## Local product proof

`CHROMIUM_PATH=/path/to/chromium python3 scripts/qa_library_capacity_originals.py --width 390` passed in Light and Dark. The fixture used actual Library uploads, a saved Queue carousel, a second tab claiming the last slot, and downloads whose bytes matched the input PNGs. Explicitly removing a Library entry already attached to the carousel did not remove its original from Queue. Both originals survived reload with an unchanged saved post.

This prevents new losses; it cannot restore files removed by an earlier version. The cap stays at 40. Direct Composer attachments, provider calls, Team media, Calendar, and the approved brand are unchanged. No provider or hosted configuration was exercised.

The explicit removal proof above uses the current tab. A separate fixture found that removing from a stale Library tab can still lose an original newly attached to a Queue post in another tab. Capacity handling does not fix that case; see the [separate explicit removal repair](QA-LIBRARY-REMOVE-SHARED-ORIGINAL.md).
