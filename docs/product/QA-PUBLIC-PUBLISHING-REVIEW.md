# Publishing guide: review the right saved post

The public guide on r269 said **Check delivery record** for a synced Personal Ready post. From that guide, the real Queue row offered only **Review delivery**, so following the published instruction stopped at a missing button. The browser baseline found zero matches for the old phrase on the exact post.

The guide now names **Review delivery** and explains that it opens the specific server record without changing or sending the post. At 320px touch and 1440px keyboard, the browser followed **Open Queue** from the guide, used its exact label on a synthetic synced Ready post, and displayed that post's separate delivery note. The fixture allows only reads, uses two distinct synced post IDs, and leaves the requested post Ready. Browser-only posts still offer **Mark as posted**. No provider, real account, outbound message, or hosted state was involved.

Repeat: `CHROMIUM_PATH=/path/to/chromium python scripts/qa_publishing_handoff_modes.py`.
