# Library search includes later saved items

Before: Save accepted template 201, but the Library capped the visible rows before searching. The template could not be found, edited or used from the Library. Reproduced at 320px through the real app.

After: Search matches saved names and content before limiting each category to 200 shown rows. Exact names come first; if more matches exist, the existing status reports the shown and total counts. Edits continue to use original record indices. Compose shortcuts remain unchanged; use any matching template directly from Library.

At 320, 390 and 1440px, `scripts/qa_library_search_full_inventory.py` added item 201, found it by name and content, edited it, reloaded, sent the caption to Compose, deleted and restored it, and checked that item 1 was untouched. All provider/network calls were blocked. This does not establish hosted media storage or live delivery.
