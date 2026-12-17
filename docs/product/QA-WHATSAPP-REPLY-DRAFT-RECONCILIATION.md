# Reconcile an accepted WhatsApp reply with its original draft

Before: a delayed accepted reply could arrive after the operator switched workspaces. Reopening its original conversation could show both the accepted reply in history and the same text as a sendable draft.

After: only the exact unchanged scoped saved draft that was submitted may be consumed by a matching accepted receipt. Another workspace's unsaved or saved drafts, notices and history stay untouched. A new save, different body or template, failed or ambiguous response, and dry run keep their draft. The receipt validator, provider route and local rehearsal do not change.

Product QA: two real Chromium viewport journeys use only fictional intercepted responses. They exercise exact draft storage and reload, same-ID threads in two workspaces, still-typing or resaved drafts, and multiple uncertain outcomes. No real WhatsApp request, message or account.

`CHROMIUM_PATH=/tmp/chromium python scripts/qa_whatsapp_reply_draft_reconcile.py`: 390px touch and 1440px keyboard verified. A reopened source thread whose read is still loading does not show the consumed draft, while an intentionally re-saved identical draft or one saved with a different template stays. The existing reply-outcome, visible-refresh, older-history and local-draft suites also remain separate.
