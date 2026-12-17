## Approach

Keep the main client review dialog authoritative. The inline module reports a typed changed/unavailable response, or the current API's explicit unavailable error, while a generic missing optional endpoint has no effect on standard feedback. A fresh inline read must return a comments list before mounting inline controls.

On an authoritative terminal state, invalidate the exact view session, remove inline quotes/notes/actions, and expose any separately typed inline note as a read-only textarea. A later response from an old view cannot restore it. Closing clears both recovery fields. Maintain the app logo, theme, CSS tokens, and invitations unchanged.
