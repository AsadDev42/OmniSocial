# Preserve a Team Studio video through draft reload

**Goal:** A signed-in editor uploads once in the existing Team Library, chooses **Use in Compose**, saves a Reel draft, and can later open it from Queue after the temporary Studio preview link expired. An authorized current workspace member can read the same original; no non-member or publishing provider gets it.

**Global constraints:** No provider traffic, no new dependency or browse surface, no new permissions. Preserve exact workspace isolation, roles, unlinked media work, local planning and approved identity. Draft-only means not build a share, review submission, manual-send/automatic provider path or publish permission here.

**Review focus:** expired URL, missing file/oversized preview, stale or retried edits, removed membership, and all alternative ways of marking a post Ready or sharing it.

1. Trace and run the failing flow via `python scripts/qa_team_video_draft.py --expect-current-bug` with a local Playwright Chromium. Check default mode is red only because the stable reference disappeared, not the synthetic file/API.
2. Add the smallest atomic workspace/post reference and backend refusal before wiring UI. Unit test a normal unrelated workspace, unlinked draft, stale edit and supported original; keep GET signed_url responses out of the post contract and outside share/export. Keep existing role-enforced media stream and active role recheck.
3. Patch the existing Studio handoff/Compose/Queue/Edit controls. Make linked/missing status readable and keyboard clear without altering the polished shell.
4. Turn the browser regression green. Re-run shared media and workspace regressions and capture the UI at narrow and wide viewports; distinguish local, hosted and provider status in the QA docs. Do not publish on the strength of the spec or a red fixture.

[OpenSpec](../../../openspec/changes/preserve-team-video-draft/proposal.md) contains the exact acceptance criteria.
