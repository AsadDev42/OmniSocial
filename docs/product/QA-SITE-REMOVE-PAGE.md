# Remove one local page or funnel step

**Before:** Sites & Funnels offered Add page or step, but an unwanted page stayed in the draft and project ZIP unless the entire project was discarded.

**Now:** the page toolbar has a Remove page or Remove step action. Confirm the exact title and slug. The editor keeps at least one page per project, selects the next surviving page (or the previous one at the end), and keeps already-saved versions. Add generates an unused default slug even after a middle page was removed. This edits the browser draft only; it does not unpublish, overwrite, or remove a hosted page.

**Scoped verification:** the previous build failed the missing-control test. At 320/390/1440, the test exercises same-title pages, Cancel, wrong-tab conflict, failed storage write, exact selection after reload, ZIP navigation after removal, unique default slug, version restoration, and last-step protection. Adjacent stale-editor, capacity and project ZIP checks also pass. Only fictional work was modified.

**Security and design:** the mutation checks selected identities and the existing stored snapshot before save; a failed write rolls back list and selection. No dependency, secret, sync schema, endpoint, design token or logo changed. The owner deferred the separate product-wide final QA gate; this is scoped feature verification, not final launch acceptance.
