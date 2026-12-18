# Library Saved Items across two tabs

Before: with Library already open in two tabs, saving a second caption template replaced the first tab's newly saved template. The unmodified r297 browser run found only the second caption on disk.

After: a Library Save on a stale list refreshes the list and keeps the unsubmitted name and text available to retry. Stale Edit, Delete and Undo no longer overwrite a newer browser list. The same guard protects saving a customized copy of a stock example. No HTML, stored-key, backup format, server sync or design-system changes.

Run `CHROMIUM_PATH=/tmp/chromium python scripts/qa_library_saved_item_conflicts.py`. The local Chromium fixture drives real actions at 320 and 390 px (touch) and 1440 px (keyboard), checks the resulting saved records, reloads and uses no API. This checks ordered local multi-tab actions; it does not establish atomic simultaneous writes, browser support beyond Chromium, or hosted/API flows. Explicit Settings server Download uses a separate replacement workflow and was not validated here.
