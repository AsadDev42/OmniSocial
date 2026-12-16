## Why
With several post states, a Ready row expanded a 768 CSS pixel viewport to 829 and an 820 pixel viewport to 830. Important row controls fell off the right edge.

## What Changes
Constrain and wrap the Queue action group while keeping the caption and all actions visible.

## Capabilities
### New Capabilities
- `queue-layout`: Keep Queue row controls usable on a tablet.

## Impact
Scoped CSS, a browser regression test and evidence. No behavior, templates, data, API or role changes.
