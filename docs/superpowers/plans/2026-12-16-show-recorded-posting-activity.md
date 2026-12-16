# Show daily manual posting activity by network

The comparison screenshots separate daily posting volume from rolling account snapshots. OmniSocial's Queue, Composer, and bulk manual Posted paths already save `Publication recorded manually` and a Karachi recording day. The post's saved date can be a schedule, so it cannot serve as a publication receipt or recording day.

1. Read exactly the current browser-local Personal Posted rows. Use the newest manual event that hasn't been followed by an edit or another event that could change its attribution. Results-entry and stopping future repeats do not change attribution. When history is absent/ambiguous, an account is absent, the item is a message, or the item is synced/Team, leave it uncounted.
2. Apply the existing all/single/several-account, platform, exact current date, and search controls. Include accounts whose only evidence is local posting activity. Count a post once under the recorded day and network, not the saved schedule or a rolling snapshot total.
3. Render a compact table with scaled marks and explicit numbers for per-network daily counts. Dashes mean there is no matching local record in a cell, not a verified provider zero. Show the most recent 30 recorded days with a clear cap. Keep the result distinct from account snapshots/exports.
4. Verify an ordinary older scheduled Queue post marked today, another network with the same handle, an older recording vs in-range schedule, repeated marks, safe notes, edited/undated/unknown and synced/Team exclusions. Test actual browser, responsive layout, and unchanged CSV.
