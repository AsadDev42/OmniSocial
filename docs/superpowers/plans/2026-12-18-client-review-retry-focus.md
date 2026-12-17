# Keep keyboard position during a client review retry

**Who and why:** A Queue operator opening an exact Team/client review must be able to retry a failed history read without restarting keyboard navigation.

**Current journey:** Queue → Client share links → Review history → transient fetch error → Try again. Replacing the retry control currently places focus on the page body. A role change can also remove a focused disclosure when the real API denies the read.

**Plan**
1. Use the existing Editor/Admin/guest end-to-end fixture. Repeat the 503 and assert where focus goes before showing actual private feedback.
2. Keep the current native summary as the anchor when Retry removes the focused control. On denied access, clear the card as before and anchor focus to the new status only if it was already in this card.
3. Verify repeated error → retry → authorized success, Admin → Viewer authorization loss, and existing review/expiry/revocation at 320, 390 and 1440. Validate the existing review-history OpenSpec change.

**Do not change:** Approved theme, logo, Calendar, the read-only client queue, API, storage, per-link version binding, role restrictions, or publishing/delivery. Keep the existing native components; no additional controls or copy claims. Delayed responses, another card, role change, repeat failure and reopened histories must remain scoped.
