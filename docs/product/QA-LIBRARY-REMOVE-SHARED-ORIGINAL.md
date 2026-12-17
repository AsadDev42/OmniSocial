# Removing a Library entry preserves newer references

**Before:** At r267, an older Library tab could remove a file after a second tab saved it to a Queue carousel. The same confirmation rebuilt the Library from the old list and dropped an unrelated file uploaded during the prompt. Both defects reproduced with actual uploads and original downloads in disposable Chromium.

**After:** Remove checks the chosen entry again and preserves other items in the latest Library list. The file is reclaimed only if the latest Queue and saved draft references can be read and do not use it. Unreadable storage or an unfinished recovery keeps the file without keeping the Library entry. This does not restore a file deleted by earlier releases.

## Local product evidence

`CHROMIUM_PATH=/path/to/chromium python3 scripts/qa_library_remove_shared_original.py --width 390` passed in the Light and Dark app settings. Another tab saved a real carousel, saved an unsent attachment and uploaded a new file. The exact Queue and draft bytes survived removal and reload; the unrelated new Library item stayed. Separate browser storage and IndexedDB read failures kept both affected files. A genuinely unreferenced file was still reclaimed, and the older dialog could not remove it again.

This change is local browser storage only. No hosted media, provider calls, publication, Calendar or approved brand changes.
