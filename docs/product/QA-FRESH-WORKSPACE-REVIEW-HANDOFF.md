# First Team draft after accepting an invitation

**Before (r278, `b1e8497`):** At 390 px, a fresh Editor accepted the owner's actual workspace invitation and reloaded with the right role. They filtered the ordinary Queue to that Team and chose New post. Compose instead defaulted to Personal. Save for local review stored only a browser post; the Admin's Team queue stayed empty.

**After:** New post keeps the explicitly filtered active Team for an Editor, Admin or Owner. It does not assume a social account, assignee or date. If another draft already has content, the prompt lets the person back out or open that Team's separate draft without moving Personal text. A filter to an inactive workspace requires activating that workspace in Team first. The Calendar date path is unchanged.

## Verification

- Playwright Chromium at 320 and 390 px (touch) and 1440 px (keyboard) with a disposable Express/SQLite backend: the Owner created a workspace and two invitation links. Both independent recipient sessions signed up, accepted their actual links, reloaded with the correct roles, and had consumed invitation tokens.
- The Editor saved exactly one shared Draft, submitted from Queue, and could not approve it. The Admin found the same post in review and approved it to Ready. The server recorded that Admin as approver and never wrote a publication attempt. Giving up the scope-switch confirmation did not change the Personal draft; accepting it opened the separate workspace draft.
- Only the verified channel record is seeded. The browser blocks outside requests and unexpected API writes, no scheduler is running, and email and provider calls are disabled. This does not verify hosted sign-up, provider OAuth, actual sends or the full launch gate.

Replay: `CHROMIUM_PATH=/path/to/chromium python3 scripts/qa_fresh_workspace_review_handoff.py`.
