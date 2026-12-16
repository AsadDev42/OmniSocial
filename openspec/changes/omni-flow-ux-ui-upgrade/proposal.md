# Proposal: OmniSocial End-to-End Flow, UX, UI & 3D Stage Upgrade

## Why

A full 11-screen visual finish-gate audit across OmniSocial's public website and browser workspace identified 10 concrete visual, flow, and ergonomics gaps compared to top social media planners (Buffer, Later, Hootsuite, Metricool, Postiz):

1. **Website Hero 3D Collision:** Upper wireframe frames and ring in `#hero-3d-canvas` crossed behind the headline on desktop and mobile copy on `390px`.
2. **Flat Post Editor Trial (`#try-form`):** Lacked 1-click platform switcher pills, live visual character-limit meter, and balanced preview rhythm.
3. **Sparse Client Walkthrough (`#client-example`):** Underlined text-only step list lacked clear connected progress and live status state.
4. **Plain Workflow Links (`.home-workflows`) & Sequence (`.home-sequence`):** Lacked structured icon hierarchy and a purposeful closing start banner.
5. **Non-Inspectable 3D Nodes (`#studio-3d`):** Orbiting 19-channel nodes could not be selected individually by name and lacked a context-aware deep-link into the matching workspace view.
6. **App Toast Collision (`#toast`):** Bottom-center toast overlapped primary form buttons (`Add brand`, Composer media controls).
7. **Passive Entry (`#s-entry`) & Overview (`#s-dashboard`):** Entry lacked quick capability clarity; Overview's 3 setup steps were static text and `Post status` rows lacked live counts.
8. **Compose Primary Save Below Fold (`#s-composer`):** `#add-post-btn` ("Add to queue") required scrolling on `1440×900`, lacked 1-click quick platform pills, and had double-framed preview clutter.
9. **Queue Stretched Toolbar (`#s-queue`):** `#q-workspace` stretched across an entire toolbar row (~750px), stacking filters vertically.
10. **Merged Empty States & Stacked Outreach Chrome:** Empty states rendered bold title and helper sentence inline, and Outreach stacked redundant shortcut strips.

## What Changes

- Refine Three.js hero backdrop (desktop-only low horizon depth, zero headline overlap) and upgrade `#studio-3d` with an interactive 19-channel spotlight legend + mode-synced app CTA.
- Elevate `#try-form`, `#client-example`, `.home-workflows`, `.home-sequence`, and closing CTA on `website/index.html`, plus sticky rail offset on `website/features.html` and annual savings cue on `website/pricing.html`.
- Upgrade workspace shell polish in `tools/ui/layout.css` (compiled into `shadcn.css`), `app.js`, and `workspace.js`: bottom-right non-blocking `#toast`, clear block-heading `.empty` states, desktop capability checkmarks on `#s-entry`, interactive Overview checklist + live `Post status` count badges, 1-click Compose platform pills + sticky above-the-fold Review & Save bar, compact balanced Queue toolbar, and streamlined Outreach chrome.
- Bump `sw.js` cache to `omnisocial-v41-r185` and add automated contract tests.

## Non-Goals & Locked Invariants

- Keep the active white-first `shadcn/ui` + vendored `Geist` + single violet accent (`#6938dc` / `#6634d9` / `#a78bfa`) + Graphite dark theme intact.
- Zero edits to `brand/*.svg`, favicons, install icons, OG cards, or manifests (`scripts/qa_approved_identity.py`).
- Preserve `#s-calendar` interior untouched.
- Preserve strict CSP (`script-src 'self'; style-src 'self'`), zero external CDNs, zero inline `style=` / `on*=`, `index.html < 70,000` LF bytes, and all opening proof & motion invariants.
- Keep voice/audio on hold and maintain honest local-first publishing boundaries.
