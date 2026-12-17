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
