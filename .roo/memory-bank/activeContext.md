# Active Context — v124 Live Sync, Update-Check Fix & Audit Remediation

- **Branch**: `fix/v124-update-and-vercel` off `origin/main` (`ea2572c0`, PR #164 `v123`).
- **Previous Releases Shipped**: `v122` (PR #163 final 40-role audit fixes), `v123` (PR #164 empty initial workspace).
- **Current Focus (`v124`)**:
  1. Fix `update-check.js` `controllerchange` cache-busting bug (fetch fresh `version.json` instead of passing `"new"` / falling back to stale `APP_VERSION`).
  2. Remove unconditional background `../sw.js` precaching from `website/website.js` (`audit #77`).
  3. Align `website/index.html` FAQ backup path (`Settings > Backup`, `audit #52`), `website/pricing.html` meta description, `website/changelog.html` (PR #163, #164, v124), and `sitemap.xml` (`2026-12-28`).
  4. Sync Vercel (`https://omnisocial-three.vercel.app`, previously stuck on Dec 17) and GitHub Pages (`main`) on `v124`.
- **Open Blockers**: Live backend server not deployed (`SERVER_URL = ""`), root-host `robots.txt` 404 on GitHub Pages, Analytics no-account note (`#38`), Backup SVG import restore (`#50`), old-label website films, Dependabot PR #155, full `app.js` `innerHTML` taint scan on Colab.
