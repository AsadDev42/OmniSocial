# Platform-wide UI overlap review, shared shell first

Plan before code: follow the [professional UI checklist](../../product/UI-DESIGNER-CHECKLIST.md) across local app destinations. Keep navigation, shadcn/ui, logo, Calendar, records and API unchanged. The first fix is the shared header/bottom nav, popovers, focus and navigation labels; no provider or hosted data changes.

Baseline: at 320/390/600px the phone toolbar used two rows and measured 99px high. Screen-specific fixed offsets could still be 64px and hide controls underneath it. At 320px Overview's label nearly touches the edge of its target. Test the exact breakpoint edges, true focus hit detection, and popup bounds separately from scrolling document content.

Acceptance: no intersection among brand, Search and utilities at 320–1440px; phone header uses one row without losing accessible names or actions; focus stays clear of sticky header and bottom bar; menus open and close with valid geometry; audit routes in Light and Dark including local/empty state. Menu/body text stays understandable, one border only when needed. Record exclusions and any remaining screen-specific findings.

## Findings and recheck

| Severity | Before | Fix and evidence |
|---|---|---|
| P2 | Narrow header had two rows (99px), while secondary sticky controls used shorter offsets. Animating/opening the desktop profile menu at 761px overlapped the 64px header. | Phone header is one row (61px); existing compact brand, Search and all utilities fit. Menu top/bottom and action geometry passed at 320, 390, 600, 601, 760, 761, 1024 and 1440. |
| P2 | Programmatic focus restoration can leave a content action underneath the toolbar, especially the bottom actions on the settings page. | Measure the bars and scroll only the focused visible control. Real keyboard focus and center-point hit test on Export backup passed; activation produced a non-empty JSON download. |
| P3 | At 320px the Overview label had almost no space inside the nav target. Local status and the Copilot/backup labels had extra wording and ornamental separators. | Labels retain touch size and wrap safely, and the menus use plainer wording without duplicating status. |

UI/UX Pro Max was consulted for sticky chrome and focus visibility; applied scroll padding/offsets and kept shadcn/ui unchanged. No third-party dependency added.

Verification: 18 Chromium runs (eight widths in Light/Dark, plus two Urdu/RTL smoke runs); at 320 and 1440 in both themes, 17 destinations opened through their actual sidebar or More/bottom controls (68 openings), not deep links. Six scoped task paths per thorough run: Overview → Compose, draft reload, Calendar → Queue, Add Account dialog and cancel, Accounts → Connections and return, Inbox manual capture and cancel, plus the backup download. Draft reload is part of the Overview → Compose path. Security/workflow: 7/7 checks, strict OpenSpec 298; 19 neighboring local sync, navigation and module checks passed.

Only local/fixture state was covered. Real connections, hosted sync, production posting, every per-module button, screen readers, native device keyboard/zoom, and all data/role/error permutations are not asserted here. No missing entry point was found in the tested routes; this is not a blanket all-good rating.
