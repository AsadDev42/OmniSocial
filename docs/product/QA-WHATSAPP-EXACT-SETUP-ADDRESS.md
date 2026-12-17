# WhatsApp setup verifies the address shown

Before: saving service A and getting a Ready result, then typing B, left A's status, facts and dashboard link showing beside B. Check again made another request to A. Reproduced in the real setup pane with intercepted loopback fixtures at 320, 390 and 1440px.

After: editing a different address clears the old status and facts, hides its dashboard link, and leaves Save and check as the one next action. Restoring the normalized saved address passively re-enables retry. The previous in-flight check cannot override a replacement address's result or link. Verified on the same three widths by holding a valid response from A until after B returned 503.

The tests use only fictional localhost responses. This does not connect the shared workspace inbox, verify a WhatsApp number or send anything.

A same-tab Accounts detour preserves the typed unsaved address and still makes no readiness request.
