# Library link replacement checks the draft it opens

Before: adding a Library media link could show success and replace the visible attachment even though another tab had already saved a newer draft. The single-link action also had no check for original carousel files or a private Team attachment.

After: the confirmation checks exact route, draft scope, media revision, existing attachment and stored Personal draft before making changes. If storage refuses the write, the previous URL and alt text stay in Compose. Device originals, carousels and private Team videos require explicit removal in Compose rather than replacement via the Library link shortcut.

Browser regressions: `qa_library_links.py` exercises two tabs and blocked storage, and `qa_library_media_link_search.py` reloads a media-only new draft. Live publishing and hosted attachments are out of scope.
