## 1. Verify and implement
- [x] Reproduced on real Queue: one handle search matched five posts across near handles, caption mentions, and another network. No direct account filter was available.
- [x] Added one native account control, same keyboard order and shared layout. The live result count includes the exact destination even when the selected option is clipped in a compact viewport.
- [x] Chromium 320/390/1440: exact identity, similar handles and text mentions, normalized variants, unassigned, search/status/date intersection, stale account and bulk selection, keyboard focus, overflow with a long label, Edit/Back.
- [x] Desktop Chromium with a disposable loopback API: same handle in two accessible Team workspaces and Personal, with only a synthetic connection. No app API writes or external traffic in the fixture.
- [x] Re-ran Queue history, time grouping, Compose conflict, and Calendar moves. Reviewed before/after desktop and mobile with Damir Sokolovsky’s [Unslop](https://github.com/heydamir/unslop/tree/896748a3220f50b16070b065941d9abba9e9b4f3), preserving tokens and approved identity.
- [x] Real Chromium 320/390/1440: Edit reassignment prunes the moved selection while retaining a hidden row on the same account. Copy, draft status, stale delete confirmation (simulated filter change), confirmed delete and reload checked.
