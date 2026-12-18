## User flow
Daily work → AI Assistant; on mobile, More → AI Assistant. A known shortcut presents a link to the existing screen and never sends input to inference. Otherwise, an editor or above can start or continue a personal thread in the displayed workspace. Conversation works with the optional backend and local Ollama, not on GitHub Pages alone. An unavailable engine leaves the typed message intact.

## Boundaries
Reuse the Copilot APIs and database. Bind a chat to its owner and exact workspace, leave existing workspace permission checks in place, and discard stale UI responses after a session or workspace change. Chat uses local-only Ollama and no tools. No model-derived route or action is executed. Explicitly requested Compose handoffs use draft safeguards, preserve other fields, and do not select a destination, schedule or publish. Disable handoff for edits already in progress or a different Compose workspace.

## Layout
Reuse shadcn primitives and semantic tokens, one vertical transcript with divider lines, long-text wrapping, native form controls, clear status and visible focus. Keep the logo and Calendar untouched.
