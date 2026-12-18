# Do not download an outdated local Sites draft

Before: the older tab could download a previous version of HTML or ZIP if the selected project and page still existed, even after another tab saved new text or changed the first page. Before the fix, the browser test got `Downloaded home.html` instead of a refresh warning.

Now: individual HTML and project ZIP share the existing exact-snapshot check. A stale tab issues no download. It keeps visible edits and tells the user to copy any unsaved edits and reload. If the exact item was removed, the editor uses the existing selection recovery without substituting a different project into that download.

Scoped browser checks at 320/390/1440 cover both initial and explicitly pinned page selection, both download buttons, another tab's newer page order and text, exact stored data unchanged, and the correct ZIP after reload. No hosted files, accounts, or remote data changed. This retains the owner's decision to skip the separate final QA pass.
