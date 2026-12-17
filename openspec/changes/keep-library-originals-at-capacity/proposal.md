## Why

A full browser Library silently evicted its oldest entry and deleted its original file, even when a saved Queue post still referred to it.

## What changes

- Reject additions over the existing 40-item cap rather than evicting entries. Explain how to free a slot. Keep batch uploads all-or-nothing at the limit.
- Apply the same guard to “Save to Library” without limiting ordinary Compose attachment. Keep existing explicit removal, records, files and product design.
