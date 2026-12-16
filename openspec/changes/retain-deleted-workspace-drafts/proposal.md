## Why

Deleting a workspace preserves its posts as Personal records. The delete route changes those Personal datasets without advancing the authors' sync revisions. A device that still holds the earlier revision can unknowingly remove the preserved posts when it uploads its edited Personal list.

## Change

Advance each affected post owner's Personal sync revision inside the existing delete transaction. Keep authorship, statuses, shares, permissions, UI and the sync contract unchanged. A device must refresh before uploading an older Personal list. Do not change attempts to delete an empty workspace or affect an unrelated account.
