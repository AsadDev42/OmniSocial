# Campaigns toolbox keyboard implementation plan

A creator filling an Ad draft must be able to visit another Campaigns tool and return without losing form values, opening a second work panel, or having to find five off-screen tabs with a pointer.

**Contract:** [Campaigns toolbox spec](../../../openspec/changes/unify-campaigns-toolbox-tabs/specs/campaign-toolbox-tabs/spec.md). The runtime stays in the existing browser tablist and each tool's activation handler.

## Review focus
- Native-only startup and delayed extension mounting
- One visible associated tool panel and one selected/tabbable control
- Off-screen focus and no vertical page jump at 320px
- Switching through native, RSS and other extended tools without discarding the local draft
- Nested Studio tabs independent of the top strip

## Work
- [x] Record the existing failure at the desktop width and both phone widths.
- [x] Activate the same mounted, scrollable tabs and teardown behavior that the pointer uses from keyboard navigation.
- [x] Test both directions, wrap, Home and End, touch/mouse, nested controls and exact local draft data after return.
- [x] Confirm strict OpenSpec, static identity and existing campaign flows before release. Do not add a new provider action.

## Follow-up: make every tool discoverable without a sideways gesture

The 320px Campaigns view exposed 288px of a 901px row; five tool names were clipped or entirely off-screen. Use UI/UX Pro Max's keyboard-navigation guidance: keep visual and keyboard order identical, and let the existing tabs flow onto a new line instead of adding another menu. Verify initial positions, selected focus, real taps and draft preservation at 320px, 390px and 1440px, with no API traffic. No logo, routing, app permissions or tool behavior changes.

Browser evidence: the new initial-visibility assertion failed at 320px on the unmodified baseline. With the wrapped toolbar, actual workspace-menu entry passed at 320×568, 390×844 and 1440×900; all eight labels fit, RSS and Shortlinks opened by pointer, arrow and Home/End navigation kept one focused active tool, and the unsaved Ad draft stayed intact. A 320px three-tab native-only fixture also passed. No external API traffic. Approved identity check and strict OpenSpec validation passed.
