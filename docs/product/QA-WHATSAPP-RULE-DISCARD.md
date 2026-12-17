# WhatsApp rule drafts can be discarded without saving

Before: a person could rehearse an edited reply, but choosing a different rule left them stuck on the current rule with only a direction to Save. The real local-practice entry reproduced this at 320, 390 and 1440px.

After: Discard changes is visible only for unsaved rule fields. It uses the existing confirmation dialog, defaults to Cancel, and restores the last loaded or saved draft shown in that editor. Cancel preserves typed text and pause state. Confirmation clears the experiment and its preview without a storage or API write. The draft chooser works again, and a stale shared-workspace confirmation cannot affect a replacement form.

Verified the real local entry at 320/390/1440 and shared draft scopes with fictional fixtures. No live scheduling, automation, companion traffic, provider account, or messages were used.
