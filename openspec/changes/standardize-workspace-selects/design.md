## Context

Single selects currently use browser placement with several padding overrides. Section backgrounds are set via shorthand; the shared indicator must be applied after those rules. Workspace controls are separate from the marketing site.

## Goals / Non-Goals

Keep the visual caret inset and value readable with the approved neutral palette. Preserve native controls and label associations. No bespoke menu, markup changes, or API/storage changes.

## Decisions

- Use a neutral chevron on native, single-row selects, anchored 12px inside the end edge with 36px reserved for the value. Preserve native rendering for multi-row controls and for forced colors.
- Test the values in the browser across routes and check keyboard selection in Compose rather than relying on a CSS string search.

## Risks / Trade-offs

An SVG background is hidden by some high-contrast configurations. Forced colors restores the native arrow. At narrow widths text must truncate before the chevron without increasing page width.
