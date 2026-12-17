## Why

The Library's explicit removal checked an old in-memory Queue list. It could delete an original just saved in another tab. The removal also rebuilt the Library from the list observed before the confirmation, disregarding newer unrelated items.

## What changes

Read the exact target again at confirmation and remove it from the current Library list. Check fresh durable Queue and draft attachment references before reclaiming an original. Keep original bytes when storage is unreadable or recovery is pending, while still freeing the selected Library slot when that change is safe.
