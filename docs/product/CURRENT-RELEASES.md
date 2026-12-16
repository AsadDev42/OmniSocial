# Current release evidence

Keep a scoped browser fix distinct from a fully accepted product capability. The public Pages app does not deploy the optional Node/SQLite backend.

| Release | Protected outcome | Evidence and limits |
|---|---|---|
| [#47](https://github.com/AsadDev42/OmniSocial/pull/47) | Ordered original photos from Library through the local carousel | Exact order and reload on three widths; no publishing transport |
| [#48](https://github.com/AsadDev42/OmniSocial/pull/48) | Version-bound client feedback; past versions cannot be approved through an obsolete link | Real synthetic local service, separate Editor and Owner; production backend not verified |
| [#49](https://github.com/AsadDev42/OmniSocial/pull/49) | Scoped print report; Ideas to a draft and Ideas backup/restore | Real browser print and text inspection, exact scoped values; no automatic provider analytics |
| [#50](https://github.com/AsadDev42/OmniSocial/pull/50) | Platforms directory, review a suggested date/time, guard older trial drafts, Sites history, Overview touch | 17 routes covering core app navigation; public runtime bytes verified; [evidence](QA-PLATFORM-JOURNEYS.md) |
| [#51](https://github.com/AsadDev42/OmniSocial/pull/51) | Separate draft identities through reload, backup, and a second local tab | Exact edit/delete/undo; not an atomic lock between tabs |
| [#52](https://github.com/AsadDev42/OmniSocial/pull/52) | Replacing with a text-only draft will not restore the old media link | Browser reload and actual file retention verified; no files deleted |
| [#53](https://github.com/AsadDev42/OmniSocial/pull/53) | Features visitor journey plus Queue, Overview, Compose, manual Contacts, and Competitors | Five browser fixes and a scoped website redesign. 502 automated checks and 84 OpenSpec items; live Features job-jump and reflow checked at 320 and 1440px; no real service or transport. |
| [#54](https://github.com/AsadDev42/OmniSocial/pull/54) | Truthful Accounts saves, local Team roles, local WhatsApp status, visible keyboard focus | 503 automated checks and 88 OpenSpec items; live keyboard smoke at 320, 390 and 1440px. No real provider delivery. |
| [#55](https://github.com/AsadDev42/OmniSocial/pull/55) | Pricing and Help separate manual planning from connected setup | Three-browser-width Pricing path; Help in both themes, local draft and clipboard across reload. Sign-in page reached; no live provider or hosted backend tested. |
| [#56](https://github.com/AsadDev42/OmniSocial/pull/56) | One Add account editor in Social accounts | Chromium 320/390/1440 and two-tab stale-write regression. Contextual actions remain. No provider traffic. |
| [#57](https://github.com/AsadDev42/OmniSocial/pull/57) | Compare puts visitor decisions before the example screenshots | Public 320px and desktop decision anchors, exact published HTML/CSS, no publishing activity. |

The earlier 42 small fixes through #46 are a closed scoped list. #50 added four small app fixes plus its own larger marketing redesign. #51 and #52 added one small fix each. #53 adds five small fixes and one larger marketing redesign. With four in #54, that is 57 shipped small app fixes through #54; #56 adds the Social accounts editor, for 58 small app fixes through #57. These are scoped counts, not a count of all possible issues. The four large #47–49 increments count separately. Work continues through the [ten-lane anti-slop QA](QA-ANTI-SLOP-DEC-16.md). The [21 broader parity areas](FINAL-FOUR-TOOL-PARITY.md) all remain open; no exact count exists for undiscovered fine-grained defects.
