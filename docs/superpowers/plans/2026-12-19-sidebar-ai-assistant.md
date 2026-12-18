# Sidebar AI Assistant
Baseline r336. Lock route and handoff first. Use `assistant.js` for the one work surface, `workspace.css` for its flat transcript, and the existing app hooks for settings and guarded draft handoff. Use pinned UI/UX Pro Max guidance for native controls and an informative empty state, not a new library.

1. Prove a new visitor can find AI Assistant on mobile and desktop, open Calendar through a shortcut and return, without sending any input off-device.
2. Reuse existing Copilot APIs. Test real reply plumbing with a controlled model fixture, continuation, viewer and foreign-thread denial, unavailable model and stale response.
3. Transfer only explicitly selected text through Compose. Test a preexisting caption, scope, cancel, focus and unchanged scheduling/publish state.
4. Run whole-shell smoke and the approved identity check; publish to Pages and confirm the served bytes. Document real hosted inference as a separate check.
