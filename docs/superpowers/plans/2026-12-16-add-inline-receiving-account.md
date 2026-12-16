# Add a receiving account without leaving the inbox

> For agentic workers: use the Superpowers plan, run the regression against the baseline, then implement and verify the scoped change.

Goal: a first-time Manual inbox user can finish the message they started. Move the existing local add-account action into the capture screen with its platform fixed to the selected receiving network. On save, select that exact account without leaving the form. On cancel, conflict, duplicate or failed storage, keep the form unchanged.

- [ ] Capture synthetic message at 320, 390 and 1440 px with no account. Prove the existing Accounts detour leaves the already started task.
- [ ] Add same-platform local account inline using the shared account flow and existing field, dialog and plain button styles. Keep explicit no-connection/no-send claims. Use the UI/UX Pro Max empty-state action and preserve-input recommendations; no changes to tokens, logo, Calendar or navigation.
- [ ] Guard pending prompts against route, workspace, capture field and account-list changes; validate duplicates after the last prompt and before persistence. Use existing stores and validation only.
- [ ] Verify cancel, stale route/workspace/account data, duplicates, save/reload, exact handle with the same handle on another platform, and existing inbox reader and Composer account setup.
