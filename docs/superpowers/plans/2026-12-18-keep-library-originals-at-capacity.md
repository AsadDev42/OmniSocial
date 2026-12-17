# Keep saved originals at the Library limit

1. Make a real Personal Queue carousel from Library originals. Fill the existing 40 Library slots with fixture metadata so its original becomes the oldest item. Upload another actual image. Recheck downloaded original bytes after reload.
2. Reuse the rotated-copy limit behavior: refuse a batch that won't fit before ingest and prevent the shared final save from evicting any entry. Let users explicitly remove an unwanted item, then try again. “Save to Library” shares the guard; directly attaching a file remains available.
3. Check that explicitly removing an unreferenced binary frees a slot; removing a Library entry still used by the saved post must keep that post's file. Confirm the Queue row, caption and attachment bytes survive reload. No role, provider, theme, Calendar or limit changes.
4. Re-run neighboring Library, Compose, rotation and carousel browser cases. No hosted/provider verification.
