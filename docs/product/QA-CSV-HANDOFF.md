# Library CSV draft handoff

Baseline: `1983ffa` (#28) with the draft #22 handoff reapplied. In the original handoff, opening a saved result, deleting that post in another tab and then saving in Composer recreated the removed record while reporting “Post updated.” The corrected path checks the exact Personal draft and current browser queue before opening and saving. A stale tab also cannot start or confirm an import over a newer queue.

- Only committed CSV rows expose an Open post action. Invalid, duplicate and canceled rows cannot open an editor.
- The exact caption, account, date, time and time zone open as a Personal draft. Back keeps the results on the same page during that visit. After reload the transient results clear; saved drafts stay in Queue.
- The previous Composer draft is preserved; canceling the switch leaves the current edit intact. Opt-out, Calendar, provider and hosted behavior are not changed.
- `scripts/qa_csv_handoff.py`: local Chromium with synthetic rows at 320/390 px (touch) and 1440 px (mouse), including other-tab changes before preview and during confirmation, deletion before Open/Save, same-tab removal, equivalently timed duplicates, no page overflow and no external traffic.
- Existing `qa_post_csv_preview.py` and `qa_post_outreach_csv.py`: both pass 390/1440. Other engines, real devices, hosted behavior and production rollout are not verified in these runs.
