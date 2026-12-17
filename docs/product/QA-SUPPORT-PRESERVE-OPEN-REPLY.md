# Support preserves an independent unsent reply

Before: saving a second Support request or receiving delayed refreshed history replaced the whole record list. A different expanded record collapsed and its unsent reply disappeared. The first server record and revision had not changed.

After: the confirmed new record is added without remounting other editors. A stale history response cannot undo that receipt. If the operator starts a new reply during Refresh, redraw is deferred rather than erasing the new text. A transient refresh error does not discard the previous list. Stale session/permissions still invalidate old data as before. No copy is stored outside the dialog.

Product QA: `CHROMIUM_PATH=/tmp/chromium python scripts/qa_support_preserve_open_reply.py` at 390px touch and 1440px keyboard against disposable local SQLite. Tests hold both autos and explicit reads, compare exact multiline reply and focus, and verify deliberate reply submission persists after reload. Exactly two fictional tickets and one reply in each fixture only, no notifications or outside requests.

A held own receipt while Staff is selected stays out of that list. Removing the fictional operator, then refreshing, closes the stale Staff view.
