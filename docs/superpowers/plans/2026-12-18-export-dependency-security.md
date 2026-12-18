# Security review: PowerPoint export dependency

Scope before changes: existing Analytics → PowerPoint download and the same authenticated export endpoint. Keep the navigation, screens, shadcn/ui, provider integrations, scheduler and export format unchanged. No permission, secret, database or deployment changes.

1. Verify the dependency advisory from metadata and trace usage in the export. Do not reproduce the advisory.
2. Pin a fixed compatible transitive release only for PowerPoint, preserving the export library and lockfile reproducibility.
3. Run clean install, read-only production dependency audit, Analytics export and full backend regression. Record scope and rollback. No automated offensive tooling or provider traffic.

## Findings and verification

- Instagram credited [HexStrike AI](https://github.com/0x4m4/hexstrike-ai). It is not installed or attached to OmniSocial. This check used local repository controls and fixtures, not automated penetration testing.
- The production backend lock included an affected transitive image parser (npm surfaced two high entries for the same chain: `image-size` and its parent `pptxgenjs`). Advisory references: [CVE-2025-71329](https://github.com/advisories/GHSA-5p2g-fcmc-qvqq) and [CVE-2025-71330](https://github.com/advisories/GHSA-w3rx-r6r6-pgpr). The current Analytics deck builder supplies text and tables; no reachable image input was demonstrated.
- Preserve the existing export library version and set a scoped override for `image-size@2.4.0`. Clean install, 13 export/account-context tests, and the backend production npm audit passed. The separate WhatsApp companion production dependency audit reported zero known advisories. Rollback is the previous manifest and lockfile pair; taking it restores the known dependency finding.
- Pattern-based committed-tree scan: no matches outside synthetic test fixtures and the scanner definitions; only example environment files are tracked. This does not validate external secrets, deployed configuration, or unpublished history.
- Hosted/provider security and real-account acceptance were not run. A clean dependency audit is not a full security guarantee.
- After the override, all 834 local backend tests (826 functional plus 8 trust) and the strict workflow gate (7/7; 296 OpenSpec items) passed. The earlier Inbox frontend release was byte-matched on GitHub Pages; this dependency fix ships source and does not change the static UI or deploy a hosted backend.
