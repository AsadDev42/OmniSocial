## Why

Library can save thousands of items but its search currently sees only the first 200 rendered rows per type.

## What Changes

Search matches the full saved inventory before applying the display limit. An exact name match is shown even when it also matches many items by content. Show the visible/total counts when limited.

## Impact

Personal Library only. Existing item IDs by array index, persistence, composer shortcuts, design system and backend contracts remain unchanged.
