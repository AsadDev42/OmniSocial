# Sites & Funnels: local saved versions

- Plan: verify numbering beyond the retention cap, restore a saved second page without losing position, and refuse to claim success if browser storage rejects a write. No changes to routes, permissions, network, preview, lead capture, or exports.
- Baseline (draft PR #5 `f2ecc9b`): after saving 22 versions through the UI on mobile, the latest card still read v21. The 20-entry cap froze length-based numbering. Earlier duplicate labels are left intact; exact records still use their existing IDs.
- Fix: number new snapshots from the highest retained version. Keep the same editor page after a restore when it exists in that version. Failed save or restore keeps existing editor state and shows a storage message.
- Local evidence: `CHROMIUM_PATH=/tmp/chromium python scripts/qa_site_versions.py`. Enter Sites as an offline planner, edit an example page, save 22 versions, verify the 20-entry cap and v22/v21 labels, reload, restore v21, and reload again to confirm that page content. Synthetic browser quota failure checks both actions.
- No hosted writes, public sites, live leads, custom code, or export verification in this slice.
