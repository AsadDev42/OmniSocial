# Optional invitation after account setup

16 Dec 2026 · Before: bcf511c · Local browser evidence, not a hosted release

## Before
From a confirmed channel, **Invite teammates** opened generic Team and discarded the Queue intent. The one form was below the fold (email input y=1026, 981 and 806 on 320×800, 390×800 and 1440×800). Once a link was minted, its one Copy action was also below the mobile viewport (320px case y=1116) and focus was not moved there. The text already correctly said no email was sent.

## After
The Connections handoff focuses the existing Team form and states which workspace the link goes to. Its one Copy action becomes the next focus target after a confirmed create or replace. The owner can continue the requested job without inviting anyone. The contextual Continue action survives reload and Back; on return it checks the current workspace instead of reusing another workspace's channel or silently switching it. The invite form is never duplicated. Ordinary Team visits and incoming invitation URLs keep their own action context.

## Evidence
- Chromium **320/390/1440:** failed member refresh keeps the contextual form unavailable, retry reveals the same form, Continue without a write, Back/reload, create and continue in a distinct workspace, actual invitation link/copy, and manual share wording. The clipboard points to the intended local workspace, the store contains a hashed token, and the raw token is absent from the owner URL/history/UI. Each case made exactly one registration, one workspace creation and one invite request, no external call.
- `CHROMIUM_PATH=/path/to/chromium python3 scripts/qa_team_invite_handoff.py` uses the real Express and SQLite code with disposable test data. Channel status is a fixture. No providers, hosted auth, email dispatch or real users were tested.
- The approved logo, Calendar, API, permissions, email sending behaviour and scheduler were not changed.

[Plan](../superpowers/plans/2026-12-16-team-invitation-handoff.md) · [OpenSpec](../../openspec/changes/team-invitation-handoff/proposal.md)
