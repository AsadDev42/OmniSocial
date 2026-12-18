# Sites & Funnels: avoid overwriting another tab

**Before:** an old editor could erase a newer save, including when a Delete confirmation remained open while the second tab edited the project. Opening the destination list also reloaded the editor's internal snapshot without updating its form.

**Now:** when this tab detects a newer saved collection, it doesn't write the older copy. The user can copy any unsaved text before reloading. Delete also checks the original snapshot if it changed inside this tab during confirmation. Looking up site and funnel destinations in Campaigns no longer updates the editor's state.

**Evidence:** the original version failed the exact two-tab delete assertion. The repaired flow passes at 320/390/1440: stale confirmation and old text cannot replace the newer copy; passive listing does not clear the check; current text stays visible; reload exposes the newer copy and a subsequent edit saves in both tabs. No external requests, hosted publishing, or provider changes. Browser storage is not a transaction across simultaneous writers.
