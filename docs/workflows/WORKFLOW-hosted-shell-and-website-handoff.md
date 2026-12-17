# WORKFLOW: Hosted Offline Shell & Marketing Website Try-It Handoff
**Version**: 1.0
**Date**: 2026-12-17
**Author**: Workflow Architect (with Reality Checker pass)
**Status**: Approved
**Implements**: W-04 (`backend/src/hosted.js`), W-75 (`website/*.html`, `website/website.js`, `website/three-stage.js`, `app.js`)

---

## Overview
Covers (1) optional same-origin hosted static delivery (`OMNI_HOSTED_UI=1`) serving ONLY the verified `sw.js` asset allowlist with strict CSP headers and zero repository-root leakage, and (2) the public marketing visitor journey from the website Try-It / Platform Preview / 3D Studio hub into the offline planner's Compose section without overwriting unsaved user drafts.

---

## Actors
| Actor | Role in this workflow |
|---|---|
| Public Visitor | Browses `website/*.html`, previews a caption in `#try-form` or `#studio-3d`, and opens OmniSocial |
| Express Hosted Static Router (`backend/src/hosted.js`) | Serves strictly allowlisted static files under `/OmniSocial/*` and injects `<meta name="omni-hosted">` |
| Website Runtime (`website/website.js`, `website/three-stage.js`) | Synchronizes 19-platform strip, `#try-meter`, 3D stage, and serializes trial draft into handoff payload |
| App Entry & Composer (`app.js`) | Receives trial handoff after entry gate, guards against overwriting existing unsaved drafts |

---

## Prerequisites
- W-04: `OMNI_HOSTED_UI=1` (or sandbox mode); `sw.js` exists and contains valid `SHELL` and `WEBSITE_PROOF` JSON arrays with `./`-prefixed non-traversing paths.
- W-75: Static pages loaded over GitHub Pages or `/OmniSocial/website/` under strict CSP (`script-src 'self'`, `style-src 'self'`).

---

## Trigger
- W-04: `GET /`, `GET|HEAD /OmniSocial/*`
- W-75: Visitor submits `#try-form` on `website/index.html`, clicks `Preview caption` on `website/platforms.html`, or clicks `#studio-3d-cta`

---

## Workflow Tree

### STEP 1 (W-04): Startup Allowlist Compilation
**Actor**: `installHosted(app, sandbox)` (`backend/src/hosted.js`)
**Action**: Parse `SHELL` and `WEBSITE_PROOF` arrays from `sw.js` at startup, reject any path not starting with `./` or containing `..` (`throw Error('Invalid shell asset')`), merge with explicit root allowlist (`sw.js`, `og.png`, `privacy-og.png`, `robots.txt`, `sitemap.xml`, `llms.txt`, `llms-full.txt`), and pre-inject `<meta name="omni-hosted" content="hosted|test">` into `index.html` and `website/pricing.html`.
**Timeout**: Startup synchronous (< 100ms)
**Output on SUCCESS**: Express routes registered (`GET /` -> `302 /OmniSocial/`, `app.use('/OmniSocial', ...)`)
**Output on FAILURE**: `FAILURE(malformed_sw_manifest)` -> process fails fast at boot before accepting traffic.

---

### STEP 2 (W-04): Static Request Dispatch & Containment
**Actor**: Express Hosted Static Middleware
**Action**:
1. Non-`GET`/`HEAD` requests pass through via `next()` (never intercepting `/api/*` writes).
2. Canonicalize `/OmniSocial` -> `/OmniSocial/` and `/OmniSocial/website` -> `/OmniSocial/website/` preserving query string.
3. Attach `Content-Security-Policy: frame-ancestors 'none'; object-src 'none'; base-uri 'self'`.
4. Check normalized relative `file` against strict `Set` allowlist: if absent (including `.env`, `backend/*`, `..`, dotfiles), return `404` (`404.html`).
5. Serve pre-rendered HTML from `cachedHtml` or `res.sendFile(file, { root, cacheControl: false })`.
**Timeout**: HTTP request timeout
**Observable states**: Visitor gets static asset or clean `404`; repository/backend files are strictly unreachable; DB untouched.

---

### STEP 3 (W-75): Marketing Website Preview & 3D Studio Interaction
**Actor**: `website/website.js` + `website/three-stage.js`
**Action**:
1. Selecting any platform in `.mc-platform-strip`, `.try-quick-pills`, or `#studio-3d` `[data-stage-channel]` updates `#try-platform`, `#try-meter` width/color via CSP-safe CSSOM, `#try-card` SVG (`platform-icons.svg#<id>`), and `#studio-3d-cta` href/label.
2. Submitting `#try-form` validates caption length/visibility, stores handoff payload in `localStorage` / URL handoff parameters, and navigates to `../index.html#composer`.
3. If WebGL is unavailable or `prefers-reduced-motion: reduce` is set, `#hero-3d-canvas` hides cleanly and `#studio-3d` degrades to static frame / CSS fallback without throwing.
**Timeout**: Immediate client interaction (< 50ms)
**Output on SUCCESS**: Navigates to `../index.html#composer` with platform + caption handoff -> GO TO STEP 4
**Output on FAILURE**:
  - `FAILURE(storage_unavailable)`: falls back cleanly to URL parameters / shows inline notice without losing typed text
  - `FAILURE(webgl_context_lost)`: releases Three.js resources via `cleanup()`, removes `data-webgl-ready`, keeps UI controls operable

---

### STEP 4 (W-75): App Entry & Draft-Safe Composer Import
**Actor**: `app.js`
**Action**: On opening `index.html#composer`, if user has not chosen a mode, preserve handoff across the `#s-entry` `Use local planner` click; if an unsaved Compose draft already exists, prompt/guard before overwriting; otherwise populate `#p-platform` and `#p-text` and render live preview.
**Timeout**: Immediate client load
**Output on SUCCESS**: Visitor's exact platform and caption appear ready in Compose.
**Output on FAILURE**: `FAILURE(existing_unsaved_draft)` -> existing user work is protected and never silently clobbered.

---

### ABORT_CLEANUP: WebGL & Handoff Cleanup
**Triggered by**: `pagehide` (non-bfcache), `webglcontextlost`, or invalid handoff payload.
**Actions**:
1. `three-stage.js`: cancel RAF, disconnect `ResizeObserver`/`IntersectionObserver`/`MutationObserver`, dispose geometries/materials/textures/renderer.
2. `app.js`: discard malformed handoff payload safely without touching existing `sm-posts` or `sm-draft`.

---

## State Transitions
```
Hosted asset request: [GET /OmniSocial/<p>] -> (in allowlist) -> [200 asset + CSP] | (not in allowlist) -> [404]
Visitor trial draft:  [website #try-form] -> (submit) -> [handoff pending] -> (entry gate) -> [loaded in #composer OR guarded if draft exists]
```

---

## Handoff Contracts

### Website -> App Composer
**Channel**: `../index.html#composer` + local handoff state
**Payload**: `{ platform: string (1 of 19 canonical platforms), text: string }`
**Failure response**: Malformed/oversized payload ignored safely; existing unsaved draft preserved
**Timeout**: Client navigation (offline-compatible via `sw.js`)

---

## Cleanup Inventory
| Resource | Created at step | Destroyed by | Destroy method |
|---|---|---|---|
| WebGLRenderer, CanvasTextures, GPU buffers | Step 3 | `cleanup()` on `pagehide`/`webglcontextlost` | `disposeObjectTree()` + `renderer.dispose()` |
| Temporary probe WebGL context | Step 3 (`canUseWebGL`) | Immediate post-probe | `gl.getExtension('WEBGL_lose_context')?.loseContext()` |

---

## Reality Checker Findings
| # | Finding | Severity | Spec section affected | Resolution |
|---|---|---|---|---|
| RC-W04-1 | Allowlist strictly derived from `sw.js` `SHELL` + `WEBSITE_PROOF`; verified zero repo-root traversal (`backend/`, `.env`, `docs/` all return `404`) | Info (Verified) | Step 1–2 | Confirmed clean in `backend/src/hosted.js` |
| RC-W75-1 | `website/platform-icons.svg` (17 symbols) and `website/three-stage.js` included in `sw.js` `WEBSITE_PROOF`; `ctaEl.textContent` fallback added in `d495df7` | Info (Verified) | Step 3 | Locked in `backend/test/gis-qa-integrity.test.js` & `website-threejs.test.js` |

---

## Test Cases
| Test | Trigger | Expected behavior |
|---|---|---|
| TC-01: Allowlisted asset | `GET /OmniSocial/index.html` | `200` with `<meta name="omni-hosted">` and CSP header |
| TC-02: Traversal / secret block | `GET /OmniSocial/backend/.env` or `/OmniSocial/../package.json` | `404`, zero file content leaked |
| TC-03: Try-It handoff | Select LinkedIn + type caption + submit `#try-form` | Opens Compose with `LinkedIn Profile` and exact caption |
| TC-04: Reduced-motion / no-WebGL | `prefers-reduced-motion: reduce` | Hero 3D hidden, studio static frame, zero exceptions |

---

## Assumptions
| # | Assumption | Where verified | Risk if wrong |
|---|---|---|---|
| A1 | `sw.js` stays the single source of truth for offline & hosted static files | Verified: `hosted.js:7-23` & `gis-qa-integrity.test.js` | Medium (missing asset would 404 on hosted UI) |

## Open Questions
- None.

## Spec vs Reality Audit Log
| Date | Finding | Action taken |
|---|---|---|
| 2026-12-17 | Initial build-ready spec created for W-04 and W-75 | Verified against `hosted.js`, `sw.js`, `website/*` |
