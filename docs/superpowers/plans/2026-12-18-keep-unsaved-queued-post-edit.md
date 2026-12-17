# Keep an unsaved Queue edit on accidental Cancel

A user editing an existing post can hit Cancel and lose a caption or comment. Reuse the changed-edit predicate and shared Cancel-first confirmation. Keep dirty fields when the user cancels or presses Escape. After explicit discard restore the unrelated Composer draft; after a clean exit restore it without prompting. Do not re-prompt on a Calendar handoff that already obtained confirmation. No storage, permissions or publishing changes.
