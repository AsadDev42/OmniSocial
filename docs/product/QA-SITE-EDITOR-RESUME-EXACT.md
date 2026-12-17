# Sites & Funnels reopens the exact project and page

Before: after working on a website's fourth page, reloading selected the newer unrelated Funnel and its first step. Downloading immediately returned that Funnel ZIP. Reload also reset a later step even if the Funnel was already selected.

After: the same tab keeps opaque project and page IDs only. The editor validates the exact pair before restoring it. Missing or mismatched data requires a deliberate choice and does not enable a substitute ZIP or page export. Existing project content, variant state, sandbox, and ZIP format are unchanged.

`CHROMIUM_PATH=/tmp/chromium python scripts/qa_site_editor_resume_audit.py`: actual 320/390 touch and 1440 desktop browser checks; Website fourth page, Funnel step two and Variant B, History Back, reload and downloaded archive contents, crossed IDs, missing page after version restore, removed project, and normal new-tab defaults. Fictional browser-only content; no provider calls or public deployment of any site.

The existing Sites history fixture was aligned with the already shipped strict iframe sandbox (no permission tokens, and preview document inaccessible from the editor). It retains the exact preview/history tests without re-enabling scripts.
