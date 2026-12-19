# OmniSocial Audit Fixes — 2026-12-19

Scope of this doc: **Chunk C (UI/website overlay)** only. Files touched:
`complete-ui.css`, `complete-ui.js`, and this doc. Main app (`app.js`,
`index.html`, `app.css` etc.) and the marketing website are **not** in this
overlay, so structural fixes there are listed as pending, not claimed done.
Nothing was pushed; `~/workspace/omnisocial-fix` was not run.

Load-order requirement: `complete-ui.css` must load **after**
`app.css` / `workspace.css` / `modules.css` / `shell-chrome.css` /
`shadcn.css`, and `complete-ui.js` after the main app script, or the
overrides lose specificity/order.

Design tokens kept: graphite dark surfaces, violet accent (`#7c3aed` /
hover `#8b5cf6`), existing radius/spacing. No new palette except danger red.

---

## Sab changes — chunks mein (complete list, kuch miss nahi)

### Chunk C1 — `complete-ui.css` overrides (appended, +59 lines)

| # | Change | Detail |
|---|--------|--------|
| C1.1 | Danger tokens | `--oc-danger:#b91c1c`, hover `#991b1b`, danger text `#fca5a5` (dark) / `#b91c1c` (light), danger border |
| C1.2 | Focus-visible global | 2px violet outline + offset on `:focus-visible` everywhere (was panel-only) |
| C1.3 | 44px touch targets | `button`, `.btn`, `.chipbtn`, `.themebtn`, submit/button inputs, `select`, text/email/search/url/number/date/time inputs, `.chips > *` |
| C1.4 | Checkbox/radio targets | 20px box, violet `accent-color`, label row (`label:has(>input)`, `.checkrow`) min-height 44px, pointer cursor |
| C1.5 | Calendar chips | 36px visual + `::after` expanded hit area = 44px effective; full 44px visual on `pointer:coarse` (touch), 12px font, ellipsis |
| C1.6 | Danger button styling | `.oc-danger`, `.btn.danger`, `button.danger`: filled red, white bold text, darker hover — never ghost; `!important` to beat ghost rules |
| C1.7 | Danger text | `.danger-text` strengthened (accessible red + semibold, light-theme variant) |
| C1.8 | Contrast — secondary text | `.small`, `.small-note`, `.hintline`, `.meta-text`, `.desc`, `.sub` → `--color-text-secondary` / `#c4c4cc` dark, `#3f3f46` light |
| C1.9 | Contrast — hover | ghost button hover: raised surface + full-strength text + control border; chip hover: violet border + full text; link hover violet (`#a78bfa` dark / `#6d28d9` light) |
| C1.10 | Contrast — avatar | `[class*="avatar"]`, `.who .mark`, `.shell-brand-mark`: violet bg, white semibold initials, min 32×32 |
| C1.11 | Heading hierarchy (visual) | h1 `.pagetitle` 28px/650, h2 `.sectitle` 18px/600, h3 15px/600, consistent margins; `.composer-settings-title`/`.sheet-title` 16px |
| C1.12 | Toast readability | 14px, padding 14×18, max-width 440px, graphite bg, light text, border, shadow, z-index 10000 (both themes) |
| C1.13 | Composer chips spacing | `.composer .chips` gap 8px; `.oc-advanced-toggle` margin; `.oc-collapsed{display:none!important}` utility |
| C1.14 | Library jump nav style | `.oc-libnav` pill links, 44px, violet hover border |
| C1.15 | Settings nav current state | `[aria-current]` in `.settings-layout`: violet filled, white, semibold |
| C1.16 | Reduced motion | Global `prefers-reduced-motion` kill-switch for transitions/animations |

### Chunk C2 — `complete-ui.js` enhancements (appended IIFE, +159 lines)

All non-destructive and idempotent: classes/attributes only, nothing
deleted, safe to re-run on SPA re-renders (MutationObserver, 250ms
debounce, hashchange re-run, try/catch so overlay never breaks main app).

| # | Change | Detail |
|---|--------|--------|
| C2.1 | Danger tagging | Buttons/`role=button`/inputs whose label matches `Delete / Remove / Saaf / Clear all / Disconnect / Revoke / Erase` get `.oc-danger`; excluded: `filter/search/selection` (e.g. "Remove filter" stays normal) |
| C2.2 | Duplicate chips | Inside one `.chips` container, later exact-label duplicates hidden (`.oc-collapsed` + `aria-hidden` + `data-oc-deduped`), kept in DOM |
| C2.3 | Duplicate post controls | Same dedupe for buttons inside one `.composer-actions` / `.composer-tools` / `.row-end*` / `.bulkbar` / `.toolbar` container only (same label on different cards untouched) |
| C2.4 | Composer advanced collapse | `.composer-extra` starts collapsed behind one "Advanced options / Hide advanced options" toggle (`aria-expanded`, `aria-controls`); open/closed remembered in `localStorage` (`oc-composer-advanced`) |
| C2.5 | Library grouping helper | On Library view, inserts `.oc-libnav` quick-jump nav from existing `h2.sectitle` sections (adds ids if missing); only when ≥3 sections |
| C2.6 | Settings nav correctness check | Syncs `aria-current="page"` to hash-matching or `.active` item, removes it elsewhere, makes non-button/link items focusable (`tabindex=0`), records result in `data-oc-settings-checked` |
| C2.7 | Toast longer | Toast kept visible minimum **6000ms** (re-shows if app hides earlier); click dismisses immediately; adds `role=status` + `aria-live=polite` |
| C2.8 | Roman Urdu disclosure (panel) | Completion panel shows: "Note: kuch labels Roman Urdu mein hain (some labels are in Roman Urdu)." |
| C2.9 | Re-run safety | MutationObserver + hashchange re-apply all helpers after re-render; every helper guards with `data-oc-*` flags |

### Chunk C3 — Documentation

| # | Change | Detail |
|---|--------|--------|
| C3.1 | This doc | `docs/AUDIT-FIXES-2026-12-19.md`: full change list by chunk, per-issue fix status, honest pending list |

### Not in this chunk (honest boundary)

- Other fix chunks (backend/other agents) are **not** listed here — this
  agent only owned chunk C files. Parent to merge chunk lists.
- No main-app or website files edited, nothing pushed,
  `~/workspace/omnisocial-fix` not run.

---

## Audit issues — fix status (sab 9, kuch miss nahi)

| # | Audit issue | Status | What overlay does | Still needs main-app / website edit |
|---|-------------|--------|-------------------|-------------------------------------|
| 1 | Composer difficult / duplicate chips | **Partial** | Duplicate chips hidden (C2.2), advanced section collapsed behind one toggle (C2.4), 44px chips (C1.3) | Remove duplicate chips at source in composer render; simplify composer flow/step order; decide which options are truly "advanced" |
| 2 | Library overloaded | **Partial** | Quick-jump section nav grouping (C2.5 + C1.14) | Split Library into tabs/sub-pages, add search/filter, paginate long lists |
| 3 | Settings nav | **Partial** | `aria-current` correctness sync, focusable items, visible current state (C2.6 + C1.15) | Verify each nav item points to the right section/order in main app; overlay cannot fix wrong targets |
| 4 | Danger buttons ghost | **Fixed (overlay)** | Label-matched destructive buttons filled red (C2.1 + C1.6/C1.7) | Icon-only or dynamically relabelled destructive buttons won't match text — give them a real `danger` class in main app; add confirm dialogs for irreversible actions |
| 5 | Contrast hover / avatar fail | **Fixed (overlay)** | Secondary text, ghost/chip/link hover, avatar initials contrast (C1.8–C1.10) | Token-level contrast audit of every component/state in `design-tokens.css`; overlay covers known failing spots only |
| 6 | Calendar chip small | **Fixed (overlay)** | 44px effective hit area, 44px visual on touch (C1.5) | Calendar density redesign if many posts/day (44px visual on desktop would bloat day cells) |
| 7 | Heading hierarchy | **Partial** | One visual scale h1 28 > h2 18 > h3 15 (C1.11) | Semantic order in HTML: multiple `h1.pagetitle` in one document, skipped levels — needs `index.html` heading restructure |
| 8 | Duplicate post controls | **Partial** | Exact duplicates within one actions container hidden (C2.3) | Duplicates across different containers/toolbars, and removing the duplicate render at source |
| 9 | Website "Agent Teams" stale + Roman Urdu not disclosed | **Not fixed** (website not in overlay); panel disclosure done (C2.8) | Roman Urdu note inside completion panel only | Website repo: update/remove stale "Agent Teams" copy, add Roman Urdu language disclosure on website + main app UI |

Status summary: **3 fixed in overlay** (#4, #5, #6), **5 partial**
(#1, #2, #3, #7, #8), **1 not fixed** (#9, website access needed).

---

## Verification

- `node --check complete-ui.js` → **passed** (`JS_SYNTAX_OK`).
- CSS/JS class hooks cross-checked against `index.html` class names
  (`composer`, `composer-extra`, `composer-actions`, `chips`, `chipbtn`,
  `cal`, `ghost`, `sectitle`, `pagetitle`, `settings-layout`, `checkrow`,
  `danger-text`) — read-only grep, `index.html` not edited.
- Not browser-tested: overlay load order and visual result need a live
  page check after integration (parent/main app).
- Known risks: dedupe hides by exact label within one container only;
  toast keeper only extends visibility, app timers unchanged; composer
  advanced starts collapsed (remembered choice overrides).
