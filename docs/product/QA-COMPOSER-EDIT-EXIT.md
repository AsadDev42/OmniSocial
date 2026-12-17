# Composer: exit a queued-post edit

From Queue, edit an existing post. If its exact caption, first comment or other draft fields have changed, Cancel editing now offers a Cancel-first confirmation. Escape or Cancel retains the edit and returns focus. Confirmed discard restores the independent Composer draft and leaves the queued record unchanged. Clean exit is immediate; Calendar already collects confirmation for its own handoff and does not prompt again.

`qa_composer_cancel_edit_guard.py` exercises clean and dirty exit at 320, 390, and 1440px, exact text, Escape, retained focus, and the separate draft after reload, with no network call or queued-post writes. The Calendar, new-post and draft-persistence suites exercise adjacent routes. Two older tests (Composer keyboard's platform group and Review handoff's initial Composer setup) fail earlier than this change on the baseline and are not evidence for this release.
