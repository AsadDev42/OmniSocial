## Why
After restoring a Personal backup elsewhere, Queue correctly declines to download an unavailable original. The same row reopened in Compose still said the original was saved in the current browser. The import review also called a saved preview a device attachment.

## What changes
- The import review names embedded media and saved previews without promising the portable original.
- Compose uses the referenced local asset and checks its saved bytes before displaying an original as available, never matching a different original by thumbnail.
- An older media read does not change another draft or a replacement attachment once it returns.

## Impact
Local backup copy and browser media state. No archive-schema, server, provider, Calendar, or brand change.
