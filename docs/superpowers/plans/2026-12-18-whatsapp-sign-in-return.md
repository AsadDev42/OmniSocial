# WhatsApp sign-in return

**Goal:** A signed-out workspace user opens WhatsApp, signs in on the existing Settings form, and lands on the authorized conversation list without repeating navigation.

**Locked flow and screen map:** `#whatsapp` signed out → **Open sign-in settings** → `#settings` focused server/email → authentication → `#whatsapp` workspace reader. A failed login stays on the form. The existing auth scope, role filtering, and fresh request on successful entry remain the source of truth. Local practice remains opt-in and has no connection to real messages.

**Design system:** shadcn/ui unchanged. Keep the existing button, spacing, neutral UI and mobile keyboard focus. No new screen, animation, API, storage key or permissions.

1. Extend the two-service browser journey to prove the signed-out heading, focus, destination, viewer isolation and reload without manual navigation.
2. Reuse the existing `openSettings` return intent with the fixed WhatsApp route.
3. Rerun the browser journey, the adjacent empty/setup path, strict OpenSpec, and release security checks. Report hosted verification separately; do not wait on the suspended backend for this local flow.
