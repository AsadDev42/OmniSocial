# Workspace UI evidence

Local Chromium, 360 px, empty local workspace. axe-core WCAG A/AA through 2.1 reported three visible-label mismatches on Compose and ten on Calendar including the common locale switch. Both pages returned zero violations on retest. No hosted or assistive-device test.

## Reproduction

Serve the repository on 127.0.0.1:8080 and run `CHROMIUM_PATH=/usr/bin/chromium python scripts/qa_workspace_ui.py` with Playwright. Set AXE_PATH to a local axe.min.js for the automated accessibility scan. The script uses a separate browser context per width and adds a temporary draft after the empty-state checks.

## Local results

- Keyboard suite passed at 320, 390, 720 and 1440 px including skip link, command palette, Escape, modal focus, reduced motion and page width.
- 11 destinations fit 360 and 768 px in light mode and 1440 px in dark mode. The draft, review, ready and view-all buttons opened Queue via Enter in all three contexts.
- Single local Chromium sample without axe or service worker, empty data. Load event at 1258, 1056 and 1040 ms respectively. Section switch through two animation frames took 26–120 ms. This is a rendering proxy, not an interaction percentile. Geist requested once per page. Largest checked-in PNG was the 124 KiB website preview, largest WebP was about 72 KiB. app.js (~956 KiB uncompressed) warrants profiling with real data before code splitting.
- Repeated UI generation produced identical HTML and CSS. Strict OpenSpec validation passed. No production deployment or live account tests.
- Settled-state axe scans covered the same 11 destinations at mobile and tablet sizes. Desktop also passed after resolving the Search and Profile name mismatches. Automated scans do not establish screen reader usability.
